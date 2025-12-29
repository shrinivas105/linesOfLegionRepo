class Scoring {
  /**
   * Adjusts evaluation based on player color.
   * @param {number} e - Raw evaluation from engine.
   * @param {string} c - Player color ('w' or 'b').
   */
  static getPlayerEval(e, c) { 
    return c === 'b' ? -e : e; 
  }

  /**
   * Calculates the percentage of top-tier moves played.
   */
  static getMoveQuality(t, p) { 
    return p > 0 ? Math.round((t / p) * 100) : 0; 
  }

  /**
   * Calculates the total Glory (Merit) earned in a battle.
   * Weights: Move count (25%), Quality (40%), Final Eval (35%).
   */
  static getTotalScore(m, t, e) {
    // Base score from endurance (moves played)
    const moveScore = m * 4 * 0.25;
    
    // Quality score from accuracy
    const qualityScore = this.getMoveQuality(t, m) * 0.40;
    
    // Position score (thresholded to prevent negative results)
    const evalScore = e < -3 ? 0 : Math.max(0, (e + 3) * 12 * 0.35);
    
    let baseGlory = moveScore + qualityScore + evalScore;
    let multiplier = 1;
    let report = '';

    // Tactical Penalties
    if (e <= -4) { 
      multiplier = 0.2; 
      report = 'Total rout! The legions are shattered, banners fallen, the field lost in disgrace.'; 
    }
    else if (e > -4 && e <= -2) { 
      multiplier = 0.6; 
      report = 'Broken lines! The cohort reels under heavy assault, losing ground rapidly.'; 
    }
    else if (e > -2 && e < -1) {
      multiplier = 0.8;
      report = 'Tactical retreat. You held the line, but the enemy has gained the advantage.';
    }

    const finalScore = Math.min(Math.round(baseGlory * multiplier), 100);
    return { score: finalScore, penaltyReason: report };
  }

  /**
   * Maps score and evaluation to a specific Roman Battle Rank.
   */
  static getBattleRank(score, evalVal, penalty) {
    const iconMap = {
      'Levy': '🛡️',
      'Hastatus': '🗡️',
      'Principes': '⚔️',
      'Triarius': '🔱',
      'Imperator': '🦅'
    };

    let title = 'Levy';
    let msg = 'You survived the skirmish, but showed little tactical depth.';
    let sub = 'The Senate is unimpressed. Return to the drills.';

    if (score >= 85 && evalVal >= -0.5) {
      title = 'Imperator';
      msg = 'Veni, Vidi, Vici! A flawless display of Imperial strategy.';
      sub = 'The Eagle of Rome flies high because of your command.';
    } else if (score >= 70 && evalVal >= -1.2) {
      title = 'Triarius';
      msg = 'It has come to the Triarii! You stood firm when others would have fled.';
      sub = 'Your veteran discipline saved the day.';
    } else if (score >= 55 && evalVal >= -1.8) {
      title = 'Principes';
      msg = 'The main line holds. You fought with the strength of a true Roman.';
      sub = 'A solid campaign. The territory is secured.';
    } else if (score >= 40 && evalVal >= -2.5) {
      title = 'Hastatus';
      msg = 'The front line wavered but did not break.';
      sub = 'Bloody, but unbowed. You live to fight another day.';
    }

    return { 
      title, 
      icon: iconMap[title], 
      score, 
      msg, 
      sub, 
      penaltyReason: penalty 
    };
  }

  /**
   * Returns metadata for the player's overall Legion Rank.
   */
  static getLegionRank(m) {
    const thresholds = [0, 500, 1500, 3500, 7000, 12000];
    const rankOrder = ['Recruit', 'Legionary', 'Optio', 'Centurion', 'Tribunus', 'Legatus'];
    const iconMap = {
      'Recruit': '🐚',
      'Legionary': '🛡️',
      'Optio': '📜',
      'Centurion': '🪖',
      'Tribunus': '🏛️',
      'Legatus': '🦅'
    };

    let level = 0;
    for (let i = 0; i < thresholds.length; i++) {
      if (m >= thresholds[i]) level = i;
      else break;
    }

    const title = rankOrder[level];
    let nextRank = null;
    let pointsNeeded = 0;

    if (level < rankOrder.length - 1) {
      nextRank = rankOrder[level + 1];
      pointsNeeded = thresholds[level + 1] - m;
    }

    return { 
      title, 
      icon: iconMap[title], 
      merit: m, 
      nextRank, 
      pointsNeeded, 
      rankOrder, 
      thresholds, 
      level 
    };
  }

  /**
   * Generates stern warnings if the player is at risk of demotion.
   */
  static getDemotionWarning(rankTitle, recentRanks) {
    if (rankTitle === 'Recruit' || recentRanks.length === 0) return null;

    const levy = recentRanks.filter(r => r === 'Levy').length;
    const hastatus = recentRanks.filter(r => r === 'Hastatus').length;
    const failures = levy + (hastatus * 0.5);

    if (rankTitle === 'Legionary' && levy >= 2) {
      return '⚔️ Commander: Legionary, your record is stained. One more Levy failure = <span style="color:#e74c3c">Stripped to Recruit!</span>';
    }
    if (rankTitle === 'Optio' && failures >= 2) {
      return '⚔️ Commander: Optio, the cohort mocks your weakness. Another failure = <span style="color:#e74c3c">Broken to Legionary!</span>';
    }
    if ((rankTitle === 'Centurion' || rankTitle === 'Tribunus') && failures >= 2.5) {
      return `⚔️ Commander: ${rankTitle}, your Eagle is falling. One more defeat = <span style="color:#e74c3c">Demotion!</span>`;
    }
    if (rankTitle === 'Legatus' && failures >= 3) {
      return '⚔️ Commander: Even a Legatus can be cast down. The Senate demands victory or your resignation.';
    }

    return null;
  }
}