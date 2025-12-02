import type {
  User,
  InsertUser,
  CareerPath,
  InsertCareerPath,
  Badge,
  InsertBadge,
  Quiz,
  InsertQuiz,
  Question,
  InsertQuestion,
  QuizAttempt,
  InsertQuizAttempt,
  QuestionAttempt,
  InsertQuestionAttempt,
  CodeChallenge,
  InsertCodeChallenge,
  ChallengeAttempt,
  InsertChallengeAttempt,
  InterestResponse,
  InsertInterestResponse,
  AuditLog,
  InsertAuditLog,
  UserBadge,
  DailyChallenge,
  SyllabusUpload,
} from "@shared/schema";

// Local in-memory storage implementation for data persistence.
// Not optimized — suitable for local development/testing only.

function genId(prefix = "id") {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2,8)}`;
}

export class LocalStorage {
  users = new Map<string, any>();
  passwordResetTokens = new Map<string, any>();
  careerPaths = new Map<string, any>();
  badges = new Map<string, any>();
  userBadges = new Map<string, any>();
  quizzes = new Map<string, any>();
  questions = new Map<string, any>();
  quizAttempts = new Map<string, any>();
  questionAttempts = new Map<string, any>();
  codeChallenges = new Map<string, any>();
  challengeAttempts = new Map<string, any>();
  interestResponses = new Map<string, any>();
  dailyChallenges = new Map<string, any>();
  auditLogs = new Map<string, any>();
  syllabusUploads = new Map<string, any>();
  modules = new Map<string, any>();
  lessons = new Map<string, any>();
  notifications = new Map<string, any[]>();

  // --- Users ---
  async getUser(id: string): Promise<User | undefined> {
    return this.users.get(id);
  }

  async getUserById(id: string): Promise<User | undefined> { return this.getUser(id); }

  async getUserByUsername(username: string): Promise<User | undefined> {
    for (const u of this.users.values()) if (u.username === username) return u;
    return undefined;
  }

  async getUserByEmail(email: string): Promise<User | undefined> {
    for (const u of this.users.values()) if (u.email === email) return u;
    return undefined;
  }

  async createUser(user: InsertUser): Promise<User> {
    const id = genId('user');
    const record = { id, ...user, level: 1, xp: 0, totalXp: 0, pathSelectionMode: user.pathSelectionMode || 'ai-guided', hasCompletedInterestAssessment: false, isAdmin: false, currentStreak: 0, createdAt: new Date(), lastActiveAt: new Date(), currentCareerPathId: user.currentCareerPathId || null } as any;
    this.users.set(id, record);
    return record;
  }

  async updateUser(id: string, updates: Partial<User>): Promise<User | undefined> {
    const existing = this.users.get(id);
    if (!existing) return undefined;
    const updated = { ...existing, ...updates, lastActiveAt: new Date() };
    this.users.set(id, updated);
    return updated;
  }

  async deleteUser(id: string): Promise<void> { this.users.delete(id); }

  async getUsersForLeaderboard(limit = 10): Promise<User[]> {
    return Array.from(this.users.values())
      .sort((a: any,b: any) => (b.totalXp||0)-(a.totalXp||0))
      .slice(0, limit);
  }

  // Password reset
  async createPasswordResetToken(userId: string, token: string, expiresAt: Date): Promise<void> {
    this.passwordResetTokens.set(token, { userId, token, expiresAt });
  }
  async getPasswordResetToken(token: string): Promise<{ userId: string; expiresAt: Date } | undefined> {
    return this.passwordResetTokens.get(token);
  }
  async deletePasswordResetToken(token: string): Promise<void> { this.passwordResetTokens.delete(token); }

  // Career paths
  async getCareerPaths(): Promise<CareerPath[]> { return Array.from(this.careerPaths.values()); }
  async getCareerPath(id: string): Promise<CareerPath | undefined> { return this.careerPaths.get(id); }
  async createCareerPath(p: InsertCareerPath): Promise<CareerPath> { const id = genId('path'); const rec = { id, ...p, createdAt: new Date() }; this.careerPaths.set(id, rec); return rec; }

  // Badges
  async getBadges(): Promise<Badge[]> { return Array.from(this.badges.values()); }
  async getBadge(id: string): Promise<Badge | undefined> { return this.badges.get(id); }
  async createBadge(b: InsertBadge): Promise<Badge> { const id = genId('badge'); const rec = { id, ...b, createdAt: new Date() }; this.badges.set(id, rec); return rec; }
  async getUserBadges(userId: string): Promise<Array<UserBadge & { badge: Badge }>> {
    const results: any[] = [];
    for (const ub of Array.from(this.userBadges.values())) {
      if (ub.userId === userId) {
        const badge = this.badges.get(ub.badgeId);
        results.push({ ...ub, badge });
      }
    }
    return results;
  }
  async awardBadge(userId: string, badgeId: string): Promise<UserBadge> { const id = genId('userbadge'); const rec = { id, userId, badgeId, earnedAt: new Date() }; this.userBadges.set(id, rec); return rec as any; }

  // Quizzes & Questions
  async getQuizzes(_careerPathId?: string, _userLevel?: number): Promise<Quiz[]> { return Array.from(this.quizzes.values()); }
  async getQuiz(id: string): Promise<Quiz | undefined> { return this.quizzes.get(id); }
  async getQuizById(id: string): Promise<Quiz | undefined> { return this.getQuiz(id); }
  async createQuiz(q: InsertQuiz): Promise<Quiz> { const id = genId('quiz'); const rec = { id, ...q, createdAt: new Date() }; this.quizzes.set(id, rec); return rec as any; }

  async getQuestionsByQuiz(quizId: string): Promise<Question[]> { return Array.from(this.questions.values()).filter(q => q.quizId === quizId); }
  async createQuestion(q: InsertQuestion): Promise<Question> { const id = genId('question'); const rec = { id, ...q, createdAt: new Date() }; this.questions.set(id, rec); return rec as any; }
  async createQuestions(questions: InsertQuestion[]): Promise<Question[]> { const results: any[] = []; for (const q of questions) results.push(await this.createQuestion(q)); return results; }

  // Attempts
  async createQuizAttempt(attempt: InsertQuizAttempt): Promise<QuizAttempt> { const id = genId('quizAttempt'); const rec = { id, ...attempt, completedAt: new Date() }; this.quizAttempts.set(id, rec); return rec as any; }
  async getUserQuizAttempts(userId: string): Promise<QuizAttempt[]> { return Array.from(this.quizAttempts.values()).filter(a => a.userId === userId); }
  async getRecentQuizAttempts(limit = 50): Promise<QuizAttempt[]> { return Array.from(this.quizAttempts.values()).sort((a:any,b:any)=>b.completedAt - a.completedAt).slice(0, limit); }

  async createQuestionAttempt(attempt: InsertQuestionAttempt): Promise<QuestionAttempt> { const id = genId('qAttempt'); const rec = { id, ...attempt, answeredAt: new Date() }; this.questionAttempts.set(id, rec); return rec as any; }
  async getUserQuestionAttemptsByCategory(userId: string): Promise<QuestionAttempt[]> { return Array.from(this.questionAttempts.values()).filter(a => a.userId === userId); }

  // Code challenges
  async getCodeChallenges(_careerPathId?: string, _userLevel?: number): Promise<CodeChallenge[]> { return Array.from(this.codeChallenges.values()); }
  async getCodeChallenge(id: string): Promise<CodeChallenge | undefined> { return this.codeChallenges.get(id); }
  async createCodeChallenge(c: InsertCodeChallenge): Promise<CodeChallenge> { const id = genId('code'); const rec = { id, ...c, createdAt: new Date() }; this.codeChallenges.set(id, rec); return rec as any; }
  async createChallengeAttempt(a: InsertChallengeAttempt): Promise<ChallengeAttempt> { const id = genId('cAttempt'); const rec = { id, ...a, submittedAt: new Date() }; this.challengeAttempts.set(id, rec); return rec as any; }

  // Interest responses
  async createInterestResponse(r: InsertInterestResponse): Promise<InterestResponse> { const id = genId('interest'); const rec = { id, ...r, completedAt: new Date() }; this.interestResponses.set(id, rec); return rec as any; }
  async getUserInterestResponses(userId: string): Promise<InterestResponse[]> { return Array.from(this.interestResponses.values()).filter(r => r.userId === userId); }

  // Daily challenges
  async getDailyChallenges(userId: string, date: Date): Promise<DailyChallenge[]> { return Array.from(this.dailyChallenges.values()).filter(d => d.userId === userId); }
  async createDailyChallenge(userId: string, challengeType: string, challengeId: string): Promise<DailyChallenge> { const id = genId('daily'); const rec = { id, userId, challengeType, challengeId, assignedDate: new Date(), completed: false }; this.dailyChallenges.set(id, rec); return rec as any; }
  async markDailyChallengeComplete(id: string): Promise<void> { const rec = this.dailyChallenges.get(id); if (rec) { rec.completed = true; rec.completedAt = new Date(); this.dailyChallenges.set(id, rec); } }

  // Audit logs
  async createAuditLog(log: InsertAuditLog): Promise<AuditLog> { const id = genId('audit'); const rec = { id, ...log, createdAt: new Date() }; this.auditLogs.set(id, rec); return rec as any; }
  async getAuditLogs(limit = 50): Promise<AuditLog[]> { return Array.from(this.auditLogs.values()).sort((a:any,b:any)=>b.createdAt - a.createdAt).slice(0, limit); }

  // Syllabus uploads
  async createSyllabusUpload(u: { uploadedBy: string; fileName: string; careerPathId?: string; questionsGenerated: number; }): Promise<SyllabusUpload> { const id = genId('syllabus'); const rec = { id, ...u, uploadedAt: new Date() }; this.syllabusUploads.set(id, rec); return rec as any; }

  // Modules & Lessons - in-memory model
  async getModulesForUser(user: any): Promise<any[]> {
    return Array.from(this.modules.values()).filter((m:any) => {
      if ((m.requiredLevel || 0) > (user.level || 0)) return false;
      if (user.currentCareerPathId) return m.careerPath === user.currentCareerPathId || m.careerPath === null;
      return true;
    }).sort((a:any,b:any)=>(a.order||0)-(b.order||0));
  }

  async getModuleLessons(moduleId: string): Promise<any[]> { return Array.from(this.lessons.values()).filter(l => l.moduleId === moduleId); }
  async getModule(moduleId: string): Promise<any | null> { const m = this.modules.get(moduleId); if (!m) return null; const lessons = await this.getModuleLessons(moduleId); return { ...m, lessons }; }
  async createModule(mod: { title: string; description: string; careerPath: string | null; requiredLevel: number; order: number; }): Promise<any> { const id = genId('module'); const rec = { id, ...mod, createdAt: new Date() }; this.modules.set(id, rec); return rec; }
  async createLesson(lesson: any): Promise<any> { const id = genId('lesson'); const rec = { id, ...lesson, createdAt: new Date() }; this.lessons.set(id, rec); return rec; }
  async updateModule(moduleId: string, updates: any): Promise<void> { const m = this.modules.get(moduleId); if (!m) throw new Error('Module not found'); this.modules.set(moduleId, { ...m, ...updates }); }
  async deleteModule(moduleId: string): Promise<void> { // remove lessons then module
    for (const [id, l] of this.lessons.entries()) if (l.moduleId === moduleId) this.lessons.delete(id);
    this.modules.delete(moduleId);
  }
  async updateLesson(lessonId: string, updates: any): Promise<void> { const l = this.lessons.get(lessonId); if (!l) throw new Error('Lesson not found'); this.lessons.set(lessonId, { ...l, ...updates }); }
  async deleteLesson(lessonId: string): Promise<void> { this.lessons.delete(lessonId); }
  async getLesson(lessonId: string): Promise<any | null> { return this.lessons.get(lessonId) || null; }

  async getUserProgress(userId: string): Promise<any> {
    // naive progress: look for completed lessons in dailyChallenges as placeholder
    return { completedLessons: [], completedModules: [] };
  }

  async completeLesson(userId: string, lessonId: string, score?: number): Promise<void> {
    // no-op: record a notification
    await this.createNotification(userId, 'lesson_complete', 'Lesson Complete', `Completed lesson ${lessonId}`, { lessonId, score });
  }

  // Notifications
  async createNotification(userId: string, type: string, title: string, message: string, metadata?: any) {
    const list = this.notifications.get(userId) || [];
    const id = genId('notif');
    const rec = { id, userId, type, title, message, metadata: metadata || {}, read: false, createdAt: new Date() };
    list.push(rec);
    this.notifications.set(userId, list);
    return rec;
  }

  async getUserNotifications(userId: string) { return this.notifications.get(userId) || []; }
  async markNotificationRead(userId: string, notificationId: string) { const list = this.notifications.get(userId) || []; for (const n of list) if (n.id === notificationId) n.read = true; this.notifications.set(userId, list); }
  async markAllNotificationsRead(userId: string) { const list = this.notifications.get(userId) || []; for (const n of list) n.read = true; this.notifications.set(userId, list); }

  // Helpers used by index to seed badges
  async seedBadges(): Promise<void> {
    const seed = [
      { id: 'badge_level_10', name: 'Level 10', description: 'Reached Level 10!', rarity: 'rare', icon: 'Trophy' },
      { id: 'badge_level_20', name: 'Level 20', description: 'Reached Level 20!', rarity: 'rare', icon: 'Trophy' },
      { id: 'badge_first_challenge', name: 'Code Challenger', description: 'Completed your first code challenge!', rarity: 'common', icon: 'Code2' },
    ];
    for (const b of seed) { if (!this.badges.has(b.id)) this.badges.set(b.id, { ...b, requirement: '', createdAt: new Date() }); }
  }
}

export const storage = new LocalStorage();
