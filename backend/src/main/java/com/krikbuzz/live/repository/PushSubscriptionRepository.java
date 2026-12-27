package com.krikbuzz.live.repository;

import com.krikbuzz.live.entity.PushSubscription;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface PushSubscriptionRepository extends JpaRepository<PushSubscription, String> {
    Optional<PushSubscription> findByEndpointHash(String endpointHash);
    List<PushSubscription> findByMatchIdAndEventsEnabledTrue(String matchId);
}
