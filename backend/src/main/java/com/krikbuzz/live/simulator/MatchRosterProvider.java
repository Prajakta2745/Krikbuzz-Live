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
            ),
            "ENG", List.of(
                    "P. Salt", "J. Buttler", "W. Jacks", "H. Brook", "L. Livingstone",
                    "J. Bethell", "S. Curran", "J. Archer", "A. Rashid", "M. Wood", "R. Topley"
            ),
            "SA", List.of(
                    "Q. de Kock", "R. Hendricks", "A. Markram", "H. Klaasen", "D. Miller",
                    "T. Stubbs", "M. Jansen", "K. Maharaj", "K. Rabada", "A. Nortje", "T. Shamsi"
            ),
            "NZ", List.of(
                    "D. Conway", "F. Allen", "K. Williamson", "R. Ravindra", "D. Mitchell",
                    "G. Phillips", "M. Santner", "T. Southee", "T. Boult", "L. Ferguson", "M. Henry"
            ),
            "PAK", List.of(
                    "B. Azam", "M. Rizwan", "F. Zaman", "S. Ayub", "I. Ahmed",
                    "S. Khan", "I. Wasim", "S. Afridi", "N. Shah", "H. Rauf", "A. Ahmed"
            )
    );

    private static final Map<String, List<String>> BOWLERS = Map.of(
            "IND", List.of("J. Bumrah", "M. Siraj", "A. Singh", "H. Pandya", "A. Patel", "R. Jadeja"),
            "AUS", List.of("M. Starc", "P. Cummins", "J. Hazlewood", "A. Zampa", "G. Maxwell", "M. Stoinis"),
            "ENG", List.of("J. Archer", "M. Wood", "R. Topley", "S. Curran", "A. Rashid", "L. Livingstone"),
            "SA", List.of("K. Rabada", "A. Nortje", "M. Jansen", "K. Maharaj", "T. Shamsi", "A. Markram"),
            "NZ", List.of("T. Boult", "T. Southee", "L. Ferguson", "M. Henry", "M. Santner", "G. Phillips"),
            "PAK", List.of("S. Afridi", "N. Shah", "H. Rauf", "S. Khan", "I. Wasim", "A. Ahmed")
    );

    public String getBatter(String teamCode, int index) {
        List<String> list = getAllBatters(teamCode);
        return list.get(Math.floorMod(index, list.size()));
    }

    public String getBowler(String teamCode, int overIndex) {
        List<String> list = getAllBowlers(teamCode);
        return list.get(Math.floorMod(overIndex, list.size()));
    }

    public List<String> getAllBatters(String teamCode) {
        return BATTERS.getOrDefault(teamCode == null ? "IND" : teamCode.toUpperCase(), BATTERS.get("IND"));
    }

    public List<String> getAllBowlers(String teamCode) {
        return BOWLERS.getOrDefault(teamCode == null ? "AUS" : teamCode.toUpperCase(), BOWLERS.get("AUS"));
    }
}
