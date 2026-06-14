package com.aicareer.jobradar.module.discovery.scheduler;

import com.aicareer.jobradar.module.discovery.service.JobDiscoveryService;
import com.aicareer.jobradar.module.profile.model.CandidateProfile;
import com.aicareer.jobradar.module.profile.repository.CandidateProfileRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

import java.util.ArrayList;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Set;
import java.util.concurrent.TimeUnit;

@Slf4j
@Component
@RequiredArgsConstructor
public class JobScanScheduler {

    private final JobDiscoveryService discoveryService;
    private final CandidateProfileRepository profileRepository;

    @Value("${app.scanning.enabled}")
    private boolean scanEnabled;

    @Scheduled(fixedDelayString = "${app.scanning.interval-minutes}",
               timeUnit = TimeUnit.MINUTES,
               initialDelay = 2)
    public void runScheduledScan() {
        if (!scanEnabled) {
            log.debug("Job scanning is disabled — skipping");
            return;
        }

        log.info("Starting scheduled job scan");
        List<CandidateProfile> profiles = profileRepository.findAll();

        for (CandidateProfile profile : profiles) {
            if (!profile.isProfileComplete()) continue;

            List<String> expandedRoles = expandRoles(profile);

            for (String role : expandedRoles) {
                for (String location : profile.getPreferredLocations()) {
                    try {
                        int found = discoveryService.discoverJobs(role, location);
                        log.info("Discovered {} new jobs for role={} location={}", found, role, location);
                    } catch (Exception e) {
                        log.error("Scan failed for role={} location={}", role, location, e);
                    }
                }
            }
        }

        discoveryService.refreshFreshnessScores();
        log.info("Scheduled job scan complete");
    }

    /**
     * Expands role queries based on the user's experience level.
     * FRESHER / 0_2 also searches for "junior", "entry level", "graduate", "associate"
     * prefixed variants so those jobs are picked up by scrapers that match on title.
     */
    private List<String> expandRoles(CandidateProfile profile) {
        Set<String> roles = new LinkedHashSet<>(profile.getPreferredRoles());

        String expLevel = profile.getExperienceLevel();
        if (expLevel == null) return new ArrayList<>(roles);

        boolean isFresher = expLevel.contains("FRESHER") || expLevel.contains("0_2");

        if (isFresher) {
            List<String> prefixes = List.of("junior", "entry level", "associate", "graduate");
            List<String> base = new ArrayList<>(roles);
            for (String role : base) {
                for (String prefix : prefixes) {
                    roles.add(prefix + " " + role);
                }
            }
        }

        return new ArrayList<>(roles);
    }
}
