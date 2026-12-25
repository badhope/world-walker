#!/usr/bin/env python3
"""StarBridge GitHub CONNECT 中转（只监听本机回环地址）。

香港入口用它在 127.0.0.1:18446 提供最小 HTTPS CONNECT 隧道，
北京后端经 SSH 本地端口转发访问 github.com / api.github.com，
避免大陆源站直连 GitHub 偶发超时。只允许白名单内的 443 端口。
"""

import argparse
import asyncio
import sys

ALLOWED_HOSTS = {"github.com", "api.github.com"}
MAX_HEADER_BYTES = 16 * 1024


async def pipe(reader: asyncio.StreamReader, writer: asyncio.StreamWriter) -> None:
    try:
        while True:
            data = await reader.read(65536)
            if not data:
                break
            writer.write(data)
            await writer.drain()
    except (ConnectionError, asyncio.CancelledError):
        pass
    finally:
        try:
            writer.close()
        except Exception:
            pass


async def reject(writer: asyncio.StreamWriter, status: str) -> None:
    try:
        writer.write(f"HTTP/1.1 {status}\r\nConnection: close\r\n\r\n".encode("ascii"))
        await writer.drain()
    except Exception:
        pass
    finally:
        writer.close()


async def handle(reader: asyncio.StreamReader, writer: asyncio.StreamWriter) -> None:
    try:
        raw = await asyncio.wait_for(reader.readuntil(b"\r\n\r\n"), timeout=10)
    except Exception:
        writer.close()
        return
    if len(raw) > MAX_HEADER_BYTES:
        await reject(writer, "431 Request Header Fields Too Large")
        return
    first_line = raw.decode("latin1").split("\r\n", 1)[0]
    parts = first_line.split()
    if len(parts) < 2 or parts[0].upper() != "CONNECT":
        await reject(writer, "405 Method Not Allowed")
        return
    host, sep, port = parts[1].rpartition(":")
    if not sep or host not in ALLOWED_HOSTS or port != "443":
        await reject(writer, "403 Forbidden")
        return
    try:
        upstream_reader, upstream_writer = await asyncio.wait_for(
            asyncio.open_connection(host, 443), timeout=15
        )
    except Exception:
        await reject(writer, "502 Bad Gateway")
        return
    try:
        writer.write(b"HTTP/1.1 200 Connection Established\r\n\r\n")
        await writer.drain()
    except Exception:
        upstream_writer.close()
        writer.close()
        return
    await asyncio.gather(
        pipe(reader, upstream_writer),
        pipe(upstream_reader, writer),
    )


async def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--host", default="127.0.0.1")
    parser.add_argument("--port", type=int, default=18446)
    args = parser.parse_args()
    server = await asyncio.start_server(handle, args.host, args.port)
    addresses = ", ".join(str(sock.getsockname()) for sock in server.sockets or [])
    print(f"[github-connect-proxy] listening on {addresses}", flush=True)
    async with server:
        await server.serve_forever()


if __name__ == "__main__":
    try:
        asyncio.run(main())
    except KeyboardInterrupt:
        sys.exit(0)