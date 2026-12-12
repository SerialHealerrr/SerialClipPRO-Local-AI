import os
import socket
import webbrowser
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.middleware.trustedhost import TrustedHostMiddleware
from fastapi.staticfiles import StaticFiles
from api.media import MediaFiles
from api.origem import SoDaInterface

from core.config import BASE_DIR, PASTA_DESTINO, PASTA_EXPORTADOS, PASTA_TEMP
from api.routes import router
from api.branding import router as branding_router
from api.environment import router as environment_router
from api.social import router as social_router
from api.review import router as review_router
from api.ia import router as ia_router
from api.interface import router as interface_router
from api.atualizacao import router as atualizacao_router
from api.novidades import router as novidades_router
from api.video_local import router as video_local_router
from api.publicacao import router as publicacao_router
from api.estimativa import router as estimativa_router
from core.version import APP_VERSION

from fastapi import Request
from fastapi.responses import JSONResponse
from core.textos import tr

app = FastAPI(title="Serial ClipPRO - Stream/Zero-Download Engine", version=APP_VERSION)

@app.exception_handler(Exception)
async def erro_inesperado(request: Request, erro: Exception):
    """Falha não prevista numa rota: a tela recebe uma frase clara, nunca o texto técnico da exceção.

    O traceback continua indo para o errors.log: depois desta resposta, o servidor registra a exceção.
    As falhas previstas (HTTPException, validação) não passam por aqui e mantêm a frase própria.
    """
    from core.disco import eh_disco_cheio
    chave = 'api.disco_cheio' if eh_disco_cheio(erro) else 'api.erro_inesperado'
    return JSONResponse({'detail': tr(chave)}, status_code=500)


allowed_origins = [
    origem.strip()
    for origem in os.getenv("CLIPPRO_ALLOWED_ORIGINS", "http://localhost:5173,http://127.0.0.1:5173").split(",")
    if origem.strip()
]

# Registrado primeiro = roda por dentro, depois do TrustedHost: um POST de outro site
# (mesmo sem corpo) é recusado antes de chegar a qualquer rota.
app.add_middleware(SoDaInterface)

# Só aceita requisições endereçadas ao próprio computador. Sem isso, um site
# aberto no navegador poderia usar DNS rebinding para apontar um domínio dele
# para 127.0.0.1 e chamar esta API (listar, apagar ou gerar cortes).
app.add_middleware(TrustedHostMiddleware, allowed_hosts=["127.0.0.1", "localhost", "[::1]"])

app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Os três servem vídeo ao player: MediaFiles não guarda cópia no cache do WebView (no-store) e não
# deixa o arquivo aberto com o player pausado, o que no Windows impedia apagar ou mover o vídeo
# (o Limpar cache com um preview na tela, um exportado movido no Explorer).
app.mount("/videos", MediaFiles(directory=PASTA_DESTINO), name="videos")
app.mount("/temp_clip_cache", MediaFiles(directory=PASTA_TEMP), name="temp_clip_cache")
app.mount("/exportados", MediaFiles(directory=PASTA_EXPORTADOS), name="exportados")

app.include_router(router, prefix="/api")
app.include_router(branding_router, prefix="/api")
app.include_router(environment_router, prefix="/api")
app.include_router(social_router, prefix="/api")
app.include_router(review_router, prefix="/api")
app.include_router(ia_router, prefix="/api")
app.include_router(interface_router, prefix="/api")
app.include_router(atualizacao_router, prefix="/api")
app.include_router(novidades_router, prefix="/api")
app.include_router(video_local_router, prefix="/api")
app.include_router(publicacao_router, prefix="/api")
app.include_router(estimativa_router, prefix="/api")

# API and media routes take precedence over the built React interface.
frontend_dist = BASE_DIR / "frontend" / "dist"
if frontend_dist.is_dir():
    app.mount("/", StaticFiles(directory=str(frontend_dist), html=True), name="frontend")

def run():
    import uvicorn
    from core.local_server import LocalServer

    class BrowserServer(LocalServer):
        async def startup(self, sockets=None):
            await super().startup(sockets=sockets)
            if self.started:
                webbrowser.open("http://127.0.0.1:8765", new=2)

    # Reserva a porta antes de iniciar ou abrir o navegador.
    with socket.socket() as sock:
        if hasattr(socket, 'SO_EXCLUSIVEADDRUSE'):
            sock.setsockopt(socket.SOL_SOCKET, socket.SO_EXCLUSIVEADDRUSE, 1)
        try:
            sock.bind(('127.0.0.1', 8765))
        except OSError as erro:
            raise SystemExit(
                'Não foi possível abrir a porta 8765. Se o ClipPRO já estiver '
                'rodando, use a aba existente ou encerre o terminal anterior '
                'com Ctrl+C antes de reabrir. Detalhes: ' + str(erro)
            ) from erro
        from core import registro
        from core.config import DATA_DIR
        # Em desenvolvimento os print seguem no terminal; avisos e erros também vão para o errors.log.
        registro.configurar(DATA_DIR / 'logs', APP_VERSION, console=True)
        server = BrowserServer(uvicorn.Config(app, host='127.0.0.1', port=8765, log_level='warning', log_config=None))
        print('Serial ClipPRO: http://127.0.0.1:8765 — encerre com Ctrl+C.', flush=True)
        server.run(sockets=[sock])

if __name__ == "__main__":
    run()
