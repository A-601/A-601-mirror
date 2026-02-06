-- Database Init
CREATE DATABASE IF NOT EXISTS `project`;
USE `project`;

-- 1. Users (회원 정보)
CREATE TABLE `users` (
  `id` bigint PRIMARY KEY AUTO_INCREMENT,
  `email` varchar(100) UNIQUE NOT NULL,
  `login_id` varchar(30) UNIQUE COMMENT '로그인용 아이디',
  `password` varchar(255) COMMENT '소셜 로그인 시 null',
  `nickname` varchar(50) UNIQUE NOT NULL,
  `provider` varchar(20) DEFAULT 'LOCAL' COMMENT '소셜 로그인 시 GOOGLE',
  `provider_id` varchar(255) COMMENT '10823...',
  `profile_img_id` int COMMENT 'S3 매칭',
  `is_tutorial_viewed` boolean DEFAULT false,
  `created_at` datetime DEFAULT (now()),
  `updated_at` datetime,
  `deleted_at` datetime COMMENT 'soft delete'
);

-- 2. Default Profile Images (기본 프로필)
CREATE TABLE `default_profile_images` (
  `id` int PRIMARY KEY AUTO_INCREMENT,
  `name` varchar(50) COMMENT 'ex: none, research, systemEngineer, Alien...',
  `image_url` varchar(255) NOT NULL,
  `is_active` boolean DEFAULT true
);

-- 3. User Stats (마이페이지 통계)
CREATE TABLE `user_stats` (
  `user_id` bigint PRIMARY KEY,
  `total_games` int DEFAULT 0,
  `human_win_count` int DEFAULT 0,
  `human_loss_count` int DEFAULT 0,
  `alien_win_count` int DEFAULT 0,
  `alien_loss_count` int DEFAULT 0,
  `updated_at` datetime
);

-- 4. Games (게임 요약)
CREATE TABLE `games` (
  `id` bigint PRIMARY KEY AUTO_INCREMENT,
  `started_at` datetime,
  `ended_at` datetime,
  `winner_team` varchar(20) COMMENT 'HUMAN or ALIEN',
  `total_turn` int COMMENT '총 진행 턴 수 (ex: 3일차 종료)'
);

-- 5. Game Players (게임 참가자)
CREATE TABLE `game_players` (
  `id` bigint PRIMARY KEY AUTO_INCREMENT,
  `game_id` bigint,
  `user_id` bigint,
  `role` varchar(30) COMMENT '게임 역할',
  `team` varchar(20) COMMENT 'HUMAN or ALIEN',
  `is_winner` boolean,
  `is_alive` boolean COMMENT '끝까지 살았는지 여부',
  `died_at_turn` int COMMENT '0이면 생존, 2면 2일차 사망',
  INDEX `idx_game_id` (`game_id`), -- 게임별 참가자 조회 최적화
  INDEX `idx_user_id` (`user_id`)  -- 유저별 전적 조회 최적화
);

-- 6. Game Logs (리플레이 로그)
CREATE TABLE `game_logs` (
  `id` bigint PRIMARY KEY AUTO_INCREMENT,
  `game_id` bigint,
  `turn` int COMMENT '1일차, 2일차',
  `log_type` varchar(30) COMMENT '로그 타입 (처형, 킬, 힐, 채팅 등)',
  `content` text COMMENT 'AI 판결문',
  `user_id` bigint COMMENT '행동한 사람 (nullable)',
  `target_user_id` bigint COMMENT '선택된 id',
  `created_at` datetime,
  INDEX `idx_game_turn` (`game_id`, `turn`) -- 리플레이 재생 시 게임+턴 단위 조회 최적화
);

-- DUMMY DATA INSERT
-- Default Profile Images
INSERT INTO `default_profile_images` (`name`, `image_url`) VALUES 
('Default', 'https://via.placeholder.com/150'),
('Alien', 'https://via.placeholder.com/150/0000FF/808080?Text=Alien'),
('Scientist', 'https://via.placeholder.com/150/FF0000/FFFFFF?Text=Scientist');

-- Test Users (Password: 1234)
INSERT INTO `users` (`email`, `login_id`, `password`, `nickname`, `profile_img_id`) VALUES 
('test1@ssafy.com', 'test1', '$2a$10$hkQbupVUTHJBtcpQRRSt3eDPONxdvbCREeDuNND2pDRRU2AKMaviW', 'Player1', 1),
('test2@ssafy.com', 'test2', '$2a$10$hkQbupVUTHJBtcpQRRSt3eDPONxdvbCREeDuNND2pDRRU2AKMaviW', 'Player2', 2),
('test3@ssafy.com', 'test3', '$2a$10$hkQbupVUTHJBtcpQRRSt3eDPONxdvbCREeDuNND2pDRRU2AKMaviW', 'Player3', 1),
('test4@ssafy.com', 'test4', '$2a$10$hkQbupVUTHJBtcpQRRSt3eDPONxdvbCREeDuNND2pDRRU2AKMaviW', 'Player4', 2),
('test5@ssafy.com', 'test5', '$2a$10$hkQbupVUTHJBtcpQRRSt3eDPONxdvbCREeDuNND2pDRRU2AKMaviW', 'Player5', 1),
('test6@ssafy.com', 'test6', '$2a$10$hkQbupVUTHJBtcpQRRSt3eDPONxdvbCREeDuNND2pDRRU2AKMaviW', 'Player6', 2),
('test7@ssafy.com', 'test7', '$2a$10$hkQbupVUTHJBtcpQRRSt3eDPONxdvbCREeDuNND2pDRRU2AKMaviW', 'Player7', 1),
('test8@ssafy.com', 'test8', '$2a$10$hkQbupVUTHJBtcpQRRSt3eDPONxdvbCREeDuNND2pDRRU2AKMaviW', 'Player8', 2),
('test9@ssafy.com', 'test9', '$2a$10$hkQbupVUTHJBtcpQRRSt3eDPONxdvbCREeDuNND2pDRRU2AKMaviW', 'Player9', 1),
('test0@ssafy.com', 'test0', '$2a$10$hkQbupVUTHJBtcpQRRSt3eDPONxdvbCREeDuNND2pDRRU2AKMaviW', 'Player0', 2);


-- User Stats Init
INSERT INTO `user_stats` (`user_id`, `total_games`) VALUES (1, 0), (2, 0);
