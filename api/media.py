"""Serve media without holding Windows file handles while clients pause reading."""
import os
import anyio
from starlette.responses import FileResponse
from starlette.staticfiles import StaticFiles
from starlette.datastructures import MutableHeaders
from secrets import token_hex
from core import registro


class MidiaRemovida(OSError):
    """O arquivo saiu do disco (corte apagado) enquanto o player ainda lia: esperado, não é falha.

    A conexão é encerrada do mesmo jeito; ``ruido_esperado`` tira o traceback do servidor dos logs.
    """
    ruido_esperado = True


class MediaResponse(FileResponse):
    async def chunks(self, start, end):
        while start < end:
            # Close BEFORE awaiting the network. A paused player must not lock
            # the clip for the lifetime of its HTTP connection.
            def read_chunk():
                with open(self.path, 'rb') as file:
                    file.seek(start)
                    return file.read(min(self.chunk_size, end - start))
            try:
                chunk = await anyio.to_thread.run_sync(read_chunk)
            except FileNotFoundError as erro:
                registro.atividade('player', f'Vídeo removido durante a reprodução: {self.path}')
                raise MidiaRemovida(str(erro)) from erro
            except PermissionError as erro:
                # No Windows, um arquivo apagado enquanto outro programa ainda o lê fica com a exclusão
                # pendente e recusa a abertura. Se não foi isso (antivírus segurando o arquivo), o aviso fica.
                if os.path.exists(self.path):
                    registro.aviso('arquivos', f'Vídeo bloqueado por outro programa durante a reprodução: {self.path}')
                else:
                    registro.atividade('player', f'Vídeo removido durante a reprodução: {self.path}')
                raise MidiaRemovida(str(erro)) from erro
            if not chunk:
                registro.atividade('player', f'Vídeo alterado durante a reprodução: {self.path}')
                raise MidiaRemovida('Media changed during streaming')
            start += len(chunk)
            yield chunk

    async def _handle_simple(self, send, send_header_only, send_pathsend):
        await send({'type': 'http.response.start', 'status': self.status_code, 'headers': self.raw_headers})
        if not send_header_only:
            async for chunk in self.chunks(0, int(self.headers['content-length'])):
                await send({'type': 'http.response.body', 'body': chunk, 'more_body': True})
        await send({'type': 'http.response.body', 'body': b'', 'more_body': False})

    async def _handle_single_range(self, send, start, end, file_size, send_header_only):
        headers = MutableHeaders(raw=list(self.raw_headers))
        headers['content-range'] = f'bytes {start}-{end - 1}/{file_size}'
        headers['content-length'] = str(end - start)
        await send({'type': 'http.response.start', 'status': 206, 'headers': headers.raw})
        if not send_header_only:
            async for chunk in self.chunks(start, end):
                await send({'type': 'http.response.body', 'body': chunk, 'more_body': True})
        await send({'type': 'http.response.body', 'body': b'', 'more_body': False})

    async def _handle_multiple_ranges(self, send, ranges, file_size, send_header_only):
        boundary = token_hex(13)
        length, header = self.generate_multipart(ranges, boundary, file_size, self.headers['content-type'])
        headers = MutableHeaders(raw=list(self.raw_headers))
        headers['content-type'] = f'multipart/byteranges; boundary={boundary}'
        headers['content-length'] = str(length)
        await send({'type': 'http.response.start', 'status': 206, 'headers': headers.raw})
        if not send_header_only:
            for start, end in ranges:
                await send({'type': 'http.response.body', 'body': header(start, end), 'more_body': True})
                async for chunk in self.chunks(start, end):
                    await send({'type': 'http.response.body', 'body': chunk, 'more_body': True})
                await send({'type': 'http.response.body', 'body': b'\r\n', 'more_body': True})
            await send({'type': 'http.response.body', 'body': f'--{boundary}--'.encode('latin-1'), 'more_body': True})
        await send({'type': 'http.response.body', 'body': b'', 'more_body': False})


class InterfaceFiles(StaticFiles):
    """A interface montada (frontend/dist). Os arquivos de assets/ têm o hash no nome e podem ficar guardados;
    o resto (index.html, as imagens do Como Usar) muda sem mudar de nome, então o navegador confere antes de reusar
    (304 quando nada mudou). Sem isso o WebView guardava por dias uma imagem trocada numa atualização."""

    async def get_response(self, path, scope):
        resposta = await super().get_response(path, scope)
        if path.replace('\\', '/').startswith('assets/'):
            resposta.headers['Cache-Control'] = 'public, max-age=31536000, immutable'
        else:
            resposta.headers['Cache-Control'] = 'no-cache'
        return resposta


class MediaFiles(StaticFiles):
    def file_response(self, full_path, stat_result, scope, status_code=200):
        return MediaResponse(full_path, stat_result=stat_result, status_code=status_code,
                             headers={'Cache-Control': 'no-store'})
