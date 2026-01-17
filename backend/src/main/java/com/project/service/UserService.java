package com.project.service;

import com.project.domain.user.User;
import com.project.dto.TutorialResponse;
import com.project.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class UserService {

    private final UserRepository userRepository;

    @Transactional
    public TutorialResponse getTutorialStatus(User principalUser) {
        User user = userRepository.findById(principalUser.getId())
                .orElseThrow(() -> new RuntimeException("User not found"));

        if (Boolean.TRUE.equals(user.getIsTutorialViewed())) {
            return TutorialResponse.builder()
                    .tutorialViewed(true)
                    .url(null)
                    .build();
        }

        user.markTutorialViewed();
        String videoUrl = "https://s3.media.com/mp4"; 
        return TutorialResponse.builder()
                .tutorialViewed(false)
                .url(videoUrl)
                .build();
    }
}
