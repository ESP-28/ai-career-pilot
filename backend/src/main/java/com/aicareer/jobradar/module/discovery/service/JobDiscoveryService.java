package com.aicareer.jobradar.module.discovery.service;

import com.aicareer.jobradar.module.discovery.model.Job;
import com.aicareer.jobradar.module.discovery.repository.JobRepository;
import com.aicareer.jobradar.module.discovery.scraper.JobScraper;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Slf4j
@Service
@RequiredArgsConstructor
public class JobDiscoveryService {

    private final List<JobScraper> scrapers;  // all JobScraper beans auto-injected
    private final JobRepository jobRepository;
    private final FreshnessService freshnessService;

    /**
     * Runs all registered scrapers for a given query + location pair,
     * deduplicates against existing records, and persists new jobs.
     */
    @Transactional
    public int discoverJobs(String query, String location) {
        int newJobsCount = 0;

        for (JobScraper scraper : scrapers) {
            log.info("Running scraper: {} | query={} | location={}", scraper.getSource(), query, location);
            try {
                List<Job> scraped = scraper.scrape(query, location);
                newJobsCount += saveNewJobs(scraped, scraper.getSource());
            } catch (Exception e) {
                log.error("Scraper {} failed: {}", scraper.getSource(), e.getMessage());
            }
        }

        log.info("Job discovery complete. New jobs saved: {}", newJobsCount);
        return newJobsCount;
    }

    private int saveNewJobs(List<Job> jobs, String source) {
        int saved = 0;
        for (Job job : jobs) {
            if (job.getExternalJobId() == null ||
                    jobRepository.existsBySourceAndExternalJobId(source, job.getExternalJobId())) {
                continue;
            }
            job.setFreshnessScore(freshnessService.calculateScore(job));
            jobRepository.save(job);
            saved++;
        }
        return saved;
    }

    public void refreshFreshnessScores() {
        List<Job> activeJobs = jobRepository.findAll();
        activeJobs.forEach(job -> job.setFreshnessScore(freshnessService.calculateScore(job)));
        jobRepository.saveAll(activeJobs);
    }
}
