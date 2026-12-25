package com.krikbuzz.live.websocket;

import org.springframework.http.server.ServerHttpRequest;
import org.springframework.http.server.ServerHttpResponse;
import org.springframework.stereotype.Component;
import org.springframework.web.socket.WebSocketHandler;
import org.springframework.web.socket.server.HandshakeInterceptor;
import org.springframework.web.util.UriComponentsBuilder;

import java.util.Map;

@Component
public class WebSocketHandshakeInterceptor implements HandshakeInterceptor {

    public static final String ATTR_MATCH_ID = "matchId";
    public static final String ATTR_SINCE_SEQ = "sinceSeq";

    @Override
    public boolean beforeHandshake(
            ServerHttpRequest request,
            ServerHttpResponse response,
            WebSocketHandler wsHandler,
            Map<String, Object> attributes
    ) {
        var params = UriComponentsBuilder.fromUri(request.getURI()).build().getQueryParams();
        String matchId = params.getFirst("matchId");
        if (matchId == null || matchId.isBlank()) {
            matchId = "demo";
        }
        long sinceSeq = 0L;
        String sinceRaw = params.getFirst("since");
        if (sinceRaw != null && !sinceRaw.isBlank()) {
            try {
                sinceSeq = Math.max(0L, Long.parseLong(sinceRaw.trim()));
            } catch (NumberFormatException ignored) {
                sinceSeq = 0L;
            }
        }
        attributes.put(ATTR_MATCH_ID, matchId.trim());
        attributes.put(ATTR_SINCE_SEQ, sinceSeq);
        return true;
    }

    @Override
    public void afterHandshake(
            ServerHttpRequest request,
            ServerHttpResponse response,
            WebSocketHandler wsHandler,
            Exception exception
    ) {
        // No-op
    }
}
