package com.cfs.BMS;

import com.sun.net.httpserver.HttpExchange;
import com.sun.net.httpserver.HttpServer;

import java.io.IOException;
import java.net.InetSocketAddress;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.Map;

public final class TixifyFrontendServer {
    private static final int PORT = Integer.getInteger("tixify.frontend.port", 5500);
    private static final Path WEB_ROOT = Path.of("frontend").toAbsolutePath().normalize();
    private static final Map<String, String> CONTENT_TYPES = Map.of(
            ".html", "text/html; charset=UTF-8",
            ".css", "text/css; charset=UTF-8",
            ".js", "application/javascript; charset=UTF-8",
            ".svg", "image/svg+xml",
            ".png", "image/png",
            ".jpg", "image/jpeg",
            ".jpeg", "image/jpeg",
            ".webp", "image/webp",
            ".ico", "image/x-icon"
    );

    private TixifyFrontendServer() {}

    public static void main(String[] args) throws IOException {
        if (!Files.isDirectory(WEB_ROOT)) {
            throw new IllegalStateException("Frontend folder not found: " + WEB_ROOT);
        }

        HttpServer server = HttpServer.create(new InetSocketAddress("127.0.0.1", PORT), 0);
        server.createContext("/", TixifyFrontendServer::serve);
        server.start();
        System.out.println("Tixify Frontend listening on http://localhost:" + PORT);
        System.out.println("Serving files from " + WEB_ROOT);
    }

    private static void serve(HttpExchange exchange) throws IOException {
        if (!"GET".equalsIgnoreCase(exchange.getRequestMethod()) &&
                !"HEAD".equalsIgnoreCase(exchange.getRequestMethod())) {
            send(exchange, 405, "Method Not Allowed");
            return;
        }

        String requestPath = exchange.getRequestURI().getPath();
        String relativePath = requestPath.equals("/") ? "index.html" : requestPath.substring(1);
        Path file = WEB_ROOT.resolve(relativePath).normalize();
        if (!file.startsWith(WEB_ROOT) || !Files.isRegularFile(file)) {
            send(exchange, 404, "Not Found");
            return;
        }

        String extension = extensionOf(file.getFileName().toString());
        String contentType = CONTENT_TYPES.getOrDefault(
                extension,
                Files.probeContentType(file) == null ? "application/octet-stream" : Files.probeContentType(file)
        );
        exchange.getResponseHeaders().set("Content-Type", contentType);
        exchange.getResponseHeaders().set("X-Content-Type-Options", "nosniff");
        if ("HEAD".equalsIgnoreCase(exchange.getRequestMethod())) {
            exchange.sendResponseHeaders(200, -1);
            exchange.close();
            return;
        }

        byte[] content = Files.readAllBytes(file);
        exchange.sendResponseHeaders(200, content.length);
        try (var output = exchange.getResponseBody()) {
            output.write(content);
        }
    }

    private static String extensionOf(String name) {
        int dot = name.lastIndexOf('.');
        return dot < 0 ? "" : name.substring(dot).toLowerCase();
    }

    private static void send(HttpExchange exchange, int status, String message) throws IOException {
        byte[] content = message.getBytes(java.nio.charset.StandardCharsets.UTF_8);
        exchange.getResponseHeaders().set("Content-Type", "text/plain; charset=UTF-8");
        exchange.sendResponseHeaders(status, content.length);
        try (var output = exchange.getResponseBody()) {
            output.write(content);
        }
    }
}