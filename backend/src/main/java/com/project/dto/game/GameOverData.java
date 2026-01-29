package com.project.dto.game;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;

import java.util.List;

@Getter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class GameOverData {
    private String winnerTeam; // "HUMAN" | "ALIEN"
    private List<GameOverUserDto> userList;
}