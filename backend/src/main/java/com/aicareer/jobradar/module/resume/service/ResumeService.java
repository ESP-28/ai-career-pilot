package com.aicareer.jobradar.module.resume.service;

import com.aicareer.jobradar.module.auth.model.User;
import com.aicareer.jobradar.module.resume.model.Resume;
import com.aicareer.jobradar.module.resume.repository.ResumeRepository;
import com.aicareer.jobradar.shared.exception.AppException;
import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@Slf4j
@Service
@RequiredArgsConstructor
public class ResumeService {

    private final ResumeRepository resumeRepository;
    private final ResumeParserService parserService;
    private final SkillExtractionService skillExtractionService;
    private final ObjectMapper objectMapper;

    @Value("${app.resume.upload-dir}")
    private String uploadDir;

    private static final List<String> ALLOWED_TYPES =
            List.of("application/pdf",
                    "application/vnd.openxmlformats-officedocument.wordprocessingml.document");

    @Transactional
    public Resume upload(MultipartFile file, User user) throws IOException {
        validateFile(file);

        String savedPath = saveFileToDisk(file, user.getId());
        String rawText   = parserService.extractText(file);

        Resume resume = Resume.builder()
                .user(user)
                .fileName(file.getOriginalFilename())
                .filePath(savedPath)
                .fileType(file.getContentType())
                .rawText(rawText)
                .build();

        resumeRepository.save(resume);

        // Async skill extraction happens in a separate step
        return resume;
    }

    @Transactional
    public Map<String, Object> extractAndSaveSkills(UUID resumeId) {
        Resume resume = resumeRepository.findById(resumeId)
                .orElseThrow(() -> AppException.notFound("Resume not found"));

        String skillsJson = skillExtractionService.extractSkillsAsJson(resume.getRawText());

        try {
            Map<String, Object> parsedData = Map.of("skills", objectMapper.readValue(skillsJson, List.class));
            resume.setParsedData(parsedData);
            resume.setProcessed(true);
            resumeRepository.save(resume);
            return parsedData;
        } catch (Exception e) {
            log.error("Failed to parse skills JSON for resume {}", resumeId, e);
            throw AppException.badRequest("Failed to extract skills from resume");
        }
    }

    public List<Resume> getResumesForUser(UUID userId) {
        return resumeRepository.findByUserIdAndActiveTrue(userId);
    }

    private void validateFile(MultipartFile file) {
        if (file.isEmpty()) {
            throw AppException.badRequest("File is empty");
        }
        if (!ALLOWED_TYPES.contains(file.getContentType())) {
            throw AppException.badRequest("Only PDF and DOCX files are supported");
        }
    }

    private String saveFileToDisk(MultipartFile file, UUID userId) throws IOException {
        Path dir = Paths.get(uploadDir, userId.toString());
        Files.createDirectories(dir);
        String filename = UUID.randomUUID() + "_" + file.getOriginalFilename();
        Path dest = dir.resolve(filename);
        file.transferTo(dest);
        return dest.toString();
    }
}
