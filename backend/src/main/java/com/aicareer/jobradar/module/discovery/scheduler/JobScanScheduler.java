package com.aicareer.jobradar.module.discovery.scheduler;

import com.aicareer.jobradar.module.discovery.service.JobDiscoveryService;
import com.aicareer.jobradar.module.profile.model.CandidateProfile;
import com.aicareer.jobradar.module.profile.repository.CandidateProfileRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

import java.util.List;
import java.util.concurrent.TimeUnit;

@Slf4j
@Component
@RequiredArgsConstructor
public class JobScanScheduler {

    private final JobDiscoveryService discoveryService;
    private final CandidateProfileRepository profileRepository;

    @Value("${app.scanning.enabled}")
    private boolean scanEnabled;

    /** Runs every N minutes as configured via app.scanning.interval-minutes */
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

            for (String role : profile.getPreferredRoles()) {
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
}
