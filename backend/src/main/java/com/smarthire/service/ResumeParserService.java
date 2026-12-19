package com.smarthire.service;

import com.smarthire.exception.BadRequestException;
import org.apache.pdfbox.Loader;
import org.apache.pdfbox.pdmodel.PDDocument;
import org.apache.pdfbox.text.PDFTextStripper;
import org.apache.poi.xwpf.extractor.XWPFWordExtractor;
import org.apache.poi.xwpf.usermodel.XWPFDocument;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.util.*;
import java.util.regex.Pattern;

@Service
public class ResumeParserService {

    private static final List<String> KNOWN_SKILLS = List.of(
            "Java", "Spring Boot", "Spring Security", "Hibernate", "JPA", "Maven", "Gradle",
            "React", "React.js", "TypeScript", "JavaScript", "Next.js", "Vue.js", "Angular",
            "Node.js", "Express.js", "HTML", "CSS", "Tailwind CSS", "Bootstrap", "Redux",
            "Python", "Django", "Flask", "FastAPI", "C++", "C#", ".NET", "Go", "Rust", "Kotlin",
            "MySQL", "PostgreSQL", "MongoDB", "Redis", "Oracle", "SQLite", "SQL",
            "Docker", "Kubernetes", "AWS", "Azure", "GCP", "Jenkins", "Git", "GitHub", "CI/CD",
            "REST API", "GraphQL", "Microservices", "Kafka", "RabbitMQ",
            "Machine Learning", "Deep Learning", "Data Science", "TensorFlow", "PyTorch", "Pandas", "NumPy",
            "Figma", "UI/UX", "Adobe XD", "Postman", "Swagger", "JUnit", "Mockito", "Selenium",
            "Linux", "Agile", "Scrum", "Data Structures", "Algorithms", "System Design"
    );

    private static final List<String> EDUCATION_KEYWORDS = List.of(
            "b.tech", "btech", "b.e.", "m.tech", "mtech", "mca", "bca", "mba", "bba",
            "b.sc", "bsc", "m.sc", "msc", "bachelor", "master", "phd", "university",
            "institute of technology", "college", "cgpa", "gpa"
    );

    public record ParsedResumeData(
            String fileType,
            String rawText,
            List<String> extractedSkills,
            String extractedEducation,
            String extractedSummary
    ) {}

    public ParsedResumeData parse(MultipartFile file) {
        if (file == null || file.isEmpty()) {
            throw new BadRequestException("Resume file cannot be empty");
        }
        String originalName = file.getOriginalFilename() != null ? file.getOriginalFilename().toLowerCase(Locale.ROOT) : "";
        String contentType = file.getContentType() != null ? file.getContentType().toLowerCase(Locale.ROOT) : "";

        String fileType;
        String rawText;
        try {
            byte[] bytes = file.getBytes();
            if (originalName.endsWith(".pdf") || contentType.contains("pdf")) {
                fileType = "PDF";
                rawText = extractPdfText(bytes);
            } else if (originalName.endsWith(".docx") || contentType.contains("wordprocessingml")) {
                fileType = "DOCX";
                rawText = extractDocxText(bytes);
            } else {
                throw new BadRequestException("Unsupported resume format. Only PDF and DOCX files are supported.");
            }
        } catch (IOException ex) {
            throw new BadRequestException("Could not read uploaded resume file: " + ex.getMessage());
        }

        String normalizedText = rawText == null ? "" : rawText.replaceAll("\\r\\n?", "\n").trim();
        List<String> skills = extractSkills(normalizedText);
        String education = extractEducation(normalizedText);
        String summary = buildSummary(normalizedText);

        return new ParsedResumeData(fileType, normalizedText, skills, education, summary);
    }

    private String extractPdfText(byte[] bytes) throws IOException {
        try (PDDocument document = Loader.loadPDF(bytes)) {
            PDFTextStripper stripper = new PDFTextStripper();
            return stripper.getText(document);
        }
    }

    private String extractDocxText(byte[] bytes) throws IOException {
        try (XWPFDocument document = new XWPFDocument(new ByteArrayInputStream(bytes));
             XWPFWordExtractor extractor = new XWPFWordExtractor(document)) {
            return extractor.getText();
        }
    }

    public List<String> extractSkills(String text) {
        if (text == null || text.isBlank()) return List.of();
        String lower = text.toLowerCase(Locale.ROOT);
        Set<String> matched = new LinkedHashSet<>();
        for (String skill : KNOWN_SKILLS) {
            String escaped = Pattern.quote(skill.toLowerCase(Locale.ROOT));
            Pattern p = Pattern.compile("(?<![a-z0-9])" + escaped + "(?![a-z0-9])");
            if (p.matcher(lower).find()) {
                matched.add(skill);
            }
        }
        return new ArrayList<>(matched);
    }

    private String extractEducation(String text) {
        if (text.isBlank()) return "";
        String[] lines = text.split("\n");
        List<String> eduLines = new ArrayList<>();
        for (String line : lines) {
            String trimmed = line.trim();
            if (trimmed.length() < 4 || trimmed.length() > 160) continue;
            String lower = trimmed.toLowerCase(Locale.ROOT);
            boolean hasKeyword = EDUCATION_KEYWORDS.stream().anyMatch(lower::contains);
            if (hasKeyword) {
                eduLines.add(trimmed);
                if (eduLines.size() >= 4) break;
            }
        }
        return String.join(" | ", eduLines);
    }

    private String buildSummary(String text) {
        if (text.isBlank()) return "";
        String compact = text.replaceAll("\\s+", " ").trim();
        return compact.length() <= 320 ? compact : compact.substring(0, 317) + "...";
    }
}
