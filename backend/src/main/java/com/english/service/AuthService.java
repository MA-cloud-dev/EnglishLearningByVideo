package com.english.service;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.baomidou.mybatisplus.core.conditions.update.LambdaUpdateWrapper;
import com.english.dto.AuthRequest;
import com.english.dto.AuthResponse;
import com.english.entity.StudyPlan;
import com.english.entity.User;
import com.english.mapper.StudyPlanMapper;
import com.english.mapper.UserMapper;
import com.english.util.JwtUtil;
import jakarta.annotation.PostConstruct;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;

@Service
@RequiredArgsConstructor
@Slf4j
public class AuthService {

    private final UserMapper userMapper;
    private final StudyPlanMapper studyPlanMapper;
    private final JwtUtil jwtUtil;
    private final BCryptPasswordEncoder passwordEncoder = new BCryptPasswordEncoder();

    @Value("${INIT_USERS:admin:123456}")
    private String initUsers;

    @PostConstruct
    public void initUsers() {
        // 解析 INIT_USERS，格式: "user1:pass1,user2:pass2"
        for (String pair : initUsers.split(",")) {
            String[] parts = pair.trim().split(":");
            if (parts.length != 2)
                continue;

            String username = parts[0].trim();
            String password = parts[1].trim();

            User existing = userMapper.selectOne(
                    new LambdaQueryWrapper<User>().eq(User::getUsername, username));
            if (existing == null) {
                User user = new User();
                user.setUsername(username);
                user.setPassword(passwordEncoder.encode(password));
                user.setCreatedAt(LocalDateTime.now());
                userMapper.insert(user);
                log.info("Initialized user: {}", username);
            }
        }

        // 将 user_id 为 NULL 的 study_plan 绑定到第一个用户（admin）
        String firstUsername = initUsers.split(",")[0].split(":")[0].trim();
        User firstUser = userMapper.selectOne(
                new LambdaQueryWrapper<User>().eq(User::getUsername, firstUsername));
        if (firstUser != null) {
            long unbound = studyPlanMapper.selectCount(
                    new LambdaQueryWrapper<StudyPlan>().isNull(StudyPlan::getUserId));
            if (unbound > 0) {
                studyPlanMapper.update(null,
                        new LambdaUpdateWrapper<StudyPlan>()
                                .isNull(StudyPlan::getUserId)
                                .set(StudyPlan::getUserId, firstUser.getId()));
                log.info("Migrated {} unbound plans to user: {}", unbound, firstUsername);
            }
        }
    }

    public AuthResponse login(AuthRequest request) {
        User user = userMapper.selectOne(
                new LambdaQueryWrapper<User>()
                        .eq(User::getUsername, request.getUsername()));

        if (user == null || !passwordEncoder.matches(request.getPassword(), user.getPassword())) {
            throw new IllegalArgumentException("用户名或密码错误");
        }

        String token = jwtUtil.generateToken(user.getId(), user.getUsername());
        return new AuthResponse(token, user.getUsername());
    }
}
