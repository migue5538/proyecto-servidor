# JWT (JSON Web Token) firmado con HS256 usando solo la librería estándar.
# Formato: base64url(cabecera) . base64url(datos) . base64url(firma HMAC-SHA256)
import base64
import hashlib
import hmac
import json
import time
from functools import wraps

from django.conf import settings
from django.contrib.auth.views import redirect_to_login
from django.core.exceptions import PermissionDenied

ALGORITMO = 'HS256'
# Cookie HttpOnly donde viaja el token: JavaScript no puede leerla.
NOMBRE_COOKIE = 'plango_jwt'
# Tiempo de validez del token (1 hora).
DURACION_SEGUNDOS = 60 * 60


class TokenInvalido(Exception):
    pass


def _codificar(datos):
    # base64url sin el relleno '=' final, como pide el estándar JWT.
    return base64.urlsafe_b64encode(datos).rstrip(b'=').decode('ascii')


def _decodificar(texto):
    return base64.urlsafe_b64decode(texto + '=' * (-len(texto) % 4))


def _firmar(mensaje):
    # Clave propia derivada de SECRET_KEY, para no reutilizarla tal cual.
    clave = hashlib.sha256(f'plango-jwt:{settings.SECRET_KEY}'.encode()).digest()
    return hmac.new(clave, mensaje, hashlib.sha256).digest()


def crear_token(usuario):
    # Genera el token con la identidad y los permisos del usuario.
    ahora = int(time.time())
    cabecera = {'alg': ALGORITMO, 'typ': 'JWT'}
    datos = {
        'sub': str(usuario.pk),
        'usuario': usuario.get_username(),
        'permisos': sorted(usuario.get_all_permissions()),
        'iat': ahora,
        'exp': ahora + DURACION_SEGUNDOS,
    }
    partes = [
        _codificar(json.dumps(parte, separators=(',', ':')).encode())
        for parte in (cabecera, datos)
    ]
    firma = _codificar(_firmar('.'.join(partes).encode()))
    return '.'.join(partes + [firma])


def verificar_token(token):
    # Devuelve los datos del token si la firma es correcta y no ha caducado.
    try:
        cabecera_b64, datos_b64, firma_b64 = token.split('.')
        cabecera = json.loads(_decodificar(cabecera_b64))
        datos = json.loads(_decodificar(datos_b64))
        firma = _decodificar(firma_b64)
    except (AttributeError, ValueError) as error:
        raise TokenInvalido('Token mal formado.') from error

    # Solo se acepta HS256: evita el ataque de cambiar el algoritmo a "none".
    if not isinstance(cabecera, dict) or cabecera.get('alg') != ALGORITMO:
        raise TokenInvalido('Algoritmo no permitido.')
    esperada = _firmar(f'{cabecera_b64}.{datos_b64}'.encode())
    if not hmac.compare_digest(firma, esperada):
        raise TokenInvalido('Firma incorrecta.')
    if not isinstance(datos, dict) or not isinstance(datos.get('exp'), int):
        raise TokenInvalido('Token sin caducidad.')
    if time.time() >= datos['exp']:
        raise TokenInvalido('Token caducado.')
    return datos


def guardar_token(respuesta, request, usuario):
    # Añade el token a la respuesta como cookie segura.
    respuesta.set_cookie(
        NOMBRE_COOKIE,
        crear_token(usuario),
        max_age=DURACION_SEGUNDOS,
        httponly=True,
        samesite='Lax',
        secure=request.is_secure(),
    )
    return respuesta


def borrar_token(respuesta):
    respuesta.delete_cookie(NOMBRE_COOKIE, samesite='Lax')
    return respuesta


class MiddlewareJWT:
    # Lee el token de la cookie en cada petición y deja sus datos en
    # request.jwt (o None si no hay token o no es válido).
    # La autenticación la hace la sesión de Django (request.user); el JWT solo
    # se acepta si pertenece al mismo usuario que tiene la sesión iniciada.
    # Debe ir después de AuthenticationMiddleware en settings.MIDDLEWARE.
    def __init__(self, get_response):
        self.get_response = get_response

    def __call__(self, request):
        request.jwt = None
        token = request.COOKIES.get(NOMBRE_COOKIE)
        if token:
            try:
                datos = verificar_token(token)
            except TokenInvalido:
                datos = None
            if (
                datos is not None
                and request.user.is_authenticated
                and datos.get('sub') == str(request.user.pk)
            ):
                request.jwt = datos
        return self.get_response(request)


def jwt_requerido(permiso=None):
    # Decorador de autorización (qué puede hacer el usuario), complementario a
    # @login_required (quién es):
    #   @jwt_requerido                           -> exige un token válido
    #   @jwt_requerido('proyecto.add_actividad') -> además exige ese permiso
    # Sin token redirige al login (LOGIN_URL); sin permiso devuelve 403.
    def decorador(vista):
        @wraps(vista)
        def envoltura(request, *args, **kwargs):
            datos = getattr(request, 'jwt', None)
            if datos is None:
                return redirect_to_login(request.get_full_path())
            if permiso and permiso not in datos.get('permisos', []):
                raise PermissionDenied
            return vista(request, *args, **kwargs)
        return envoltura

    if callable(permiso):
        vista, permiso = permiso, None
        return decorador(vista)
    return decorador
