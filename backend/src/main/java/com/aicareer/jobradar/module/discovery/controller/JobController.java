package com.aicareer.jobradar.module.discovery.controller;

import com.aicareer.jobradar.module.discovery.model.Job;
import com.aicareer.jobradar.module.discovery.repository.JobRepository;
import com.aicareer.jobradar.shared.dto.ApiResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.web.PageableDefault;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/jobs")
@RequiredArgsConstructor
public class JobController {

    private final JobRepository jobRepository;

    @GetMapping
    public ApiResponse<Page<Job>> listJobs(@PageableDefault(size = 20) Pageable pageable) {
        return ApiResponse.ok(jobRepository.findByActiveTrueOrderByPostedAtDesc(pageable));
    }

    @GetMapping("/{id}")
    public ApiResponse<Job> getJob(@PathVariable java.util.UUID id) {
        return ApiResponse.ok(jobRepository.findById(id)
                .orElseThrow(() -> com.aicareer.jobradar.shared.exception.AppException.notFound("Job not found")));
    }
}
