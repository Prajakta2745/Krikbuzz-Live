package com.krikbuzz.live.config;

import com.krikbuzz.live.websocket.MatchEventBroadcaster;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.data.redis.connection.RedisConnectionFactory;
import org.springframework.data.redis.listener.PatternTopic;
import org.springframework.data.redis.listener.RedisMessageListenerContainer;

/**
 * Optional Redis Pub/Sub wiring for horizontal scaling across multiple backend nodes.
 * Activate by setting REDIS_ENABLED=true and configuring Spring Redis host/port.
 */
@Slf4j
@Configuration
@ConditionalOnProperty(name = "app.redis.enabled", havingValue = "true")
public class RedisPubSubConfig {

    public static final String CHANNEL_PATTERN = "krikbuzz:match:*";

    @Bean
    public RedisMessageListenerContainer redisMessageListenerContainer(
            RedisConnectionFactory connectionFactory,
            MatchEventBroadcaster broadcaster
    ) {
        RedisMessageListenerContainer container = new RedisMessageListenerContainer();
        container.setConnectionFactory(connectionFactory);
        container.addMessageListener((message, pattern) -> {
            String channel = new String(message.getChannel());
            String payload = new String(message.getBody());
            String matchId = channel.substring(channel.lastIndexOf(':') + 1);
            log.debug("Received Redis fanout event for match={}", matchId);
            broadcaster.dispatchRawJsonToLocalSessions(matchId, payload);
        }, new PatternTopic(CHANNEL_PATTERN));
        return container;
    }
}
