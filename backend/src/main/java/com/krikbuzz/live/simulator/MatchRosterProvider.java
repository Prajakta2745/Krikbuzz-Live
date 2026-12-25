package com.krikbuzz.live.simulator;

import org.springframework.stereotype.Component;

import java.util.List;
import java.util.Map;

@Component
public class MatchRosterProvider {

    private static final Map<String, List<String>> BATTERS = Map.of(
            "IND", List.of(
                    "R. Sharma", "S. Gill", "V. Kohli", "S. Yadav", "R. Pant",
                    "H. Pandya", "R. Jadeja", "A. Patel", "J. Bumrah", "M. Siraj", "A. Singh"
            ),
            "AUS", List.of(
                    "T. Head", "M. Marsh", "S. Smith", "G. Maxwell", "M. Stoinis",
                    "T. David", "J. Inglis", "P. Cummins", "M. Starc", "A. Zampa", "J. Hazlewood"
            )
    );

    private static final Map<String, List<String>> BOWLERS = Map.of(
            "IND", List.of("J. Bumrah", "M. Siraj", "A. Singh", "H. Pandya", "A. Patel", "R. Jadeja"),
            "AUS", List.of("M. Starc", "P. Cummins", "J. Hazlewood", "A. Zampa", "G. Maxwell", "M. Stoinis")
    );

    public String getBatter(String teamCode, int index) {
        List<String> list = BATTERS.getOrDefault(teamCode, BATTERS.get("IND"));
        return list.get(Math.floorMod(index, list.size()));
    }

    public String getBowler(String teamCode, int overIndex) {
        List<String> list = BOWLERS.getOrDefault(teamCode, BOWLERS.get("AUS"));
        return list.get(Math.floorMod(overIndex, list.size()));
    }
}
