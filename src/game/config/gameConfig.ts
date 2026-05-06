export type DifficultyId = 'easy' | 'standard' | 'hard';

export type GameConfig = {
  title: string;
  audience: string;
  theme: string;
  hero: string;
  weapon: string;
  enemies: string;
  background: string;
  story: string;
  uniqueness: string;
  difficulty: DifficultyId;
};

export type DifficultyProfile = {
  id: DifficultyId;
  label: string;
  description: string;
  spawnMultiplier: number;
  enemySpeedMultiplier: number;
  enemyHpMultiplier: number;
  enemyDamageMultiplier: number;
  playerSpeedMultiplier: number;
  playerHpMultiplier: number;
  weaponDamageMultiplier: number;
};

export const DIFFICULTY_PROFILES: Record<DifficultyId, DifficultyProfile> = {
  easy: {
    id: 'easy',
    label: '처음 만드는 사람용',
    description: '천천히 몰려오고 체력이 넉넉합니다.',
    spawnMultiplier: 0.78,
    enemySpeedMultiplier: 0.88,
    enemyHpMultiplier: 0.86,
    enemyDamageMultiplier: 0.75,
    playerSpeedMultiplier: 1,
    playerHpMultiplier: 1.2,
    weaponDamageMultiplier: 1.08,
  },
  standard: {
    id: 'standard',
    label: '기본 뱀서류',
    description: '현재 바이브코딩 서바이버즈 기준 밸런스입니다.',
    spawnMultiplier: 1,
    enemySpeedMultiplier: 1,
    enemyHpMultiplier: 1,
    enemyDamageMultiplier: 1,
    playerSpeedMultiplier: 1,
    playerHpMultiplier: 1,
    weaponDamageMultiplier: 1,
  },
  hard: {
    id: 'hard',
    label: '하드코어 테스트',
    description: '적이 빠르고 튼튼해서 업그레이드 선택이 중요합니다.',
    spawnMultiplier: 1.22,
    enemySpeedMultiplier: 1.12,
    enemyHpMultiplier: 1.2,
    enemyDamageMultiplier: 1.15,
    playerSpeedMultiplier: 1.04,
    playerHpMultiplier: 0.92,
    weaponDamageMultiplier: 0.96,
  },
};

export const DEFAULT_GAME_CONFIG: GameConfig = {
  title: '바이브코딩 서바이버즈',
  audience: 'AI 도구로 직접 결과물을 만들고 싶은 초보자',
  theme: 'AI싱크클럽 vibe coding',
  hero: 'AI싱크클럽 로고가 적힌 파란 캡모자를 쓴 테디베어',
  weapon: '커피 자동 공격',
  enemies: '코딩 도구 기호와 워크플로우 몬스터',
  background: '야간 코딩 작업실, 터미널, 커피 디버깅, 배포 파이프라인',
  story:
    '테디는 밤새 쌓인 버그와 배포 경고를 커피로 정리하며, 완성되지 않은 아이디어를 실행 가능한 결과물로 바꾼다.',
  uniqueness:
    '게임 제작 인터뷰가 곧 프롬프트 설계서가 되고, 초보자도 추천 선택지를 눌러 바로 자기만의 뱀서류 게임을 시작할 수 있다.',
  difficulty: 'standard',
};

export const RECOMMENDATIONS = {
  themes: [
    'AI싱크클럽 vibe coding',
    '부동산 매물 상담 서바이버즈',
    '커피숍 창업 업무 던전',
    '유튜브 콘텐츠 제작 전장',
  ],
  heroes: [
    '파란 캡모자를 쓴 테디베어',
    '노트북을 든 초보 창업자',
    '헤드셋을 낀 AI 운영자',
    '커피잔을 든 강의 진행자',
  ],
  weapons: ['커피 자동 공격', '프롬프트 빔', '체크리스트 방패', '자동화 번개'],
  enemies: [
    '코딩 도구 기호와 워크플로우 몬스터',
    '미뤄진 업무와 알림 몬스터',
    '고객 문의와 문서 오류 몬스터',
    '아이디어 산만함과 마감 압박 몬스터',
  ],
  backgrounds: [
    '야간 코딩 작업실, 터미널, 커피 디버깅, 배포 파이프라인',
    '스타트업 운영실, 화이트보드, 고객 메모, 자동화 대시보드',
    '강의 준비실, 슬라이드, 녹화 장비, 커뮤니티 채팅',
    '시장 조사 전장, 리포트, 차트, 캘린더, 실행 보드',
  ],
  uniqueness: [
    '인터뷰 답변이 이미지 프롬프트와 게임 설정으로 바로 변환된다.',
    '초보자는 추천 선택지만 눌러도 완성된 게임 컨셉을 얻는다.',
    '스토리, 적, 무기, 배경이 같은 주제 안에서 일관되게 묶인다.',
    '게임을 만든 뒤 프롬프트 팩을 GitHub README로 바로 옮길 수 있다.',
  ],
};

export const getDifficulty = (id: DifficultyId) => DIFFICULTY_PROFILES[id];

export const normalizeGameConfig = (config: Partial<GameConfig>): GameConfig => ({
  ...DEFAULT_GAME_CONFIG,
  ...config,
  difficulty: config.difficulty ?? DEFAULT_GAME_CONFIG.difficulty,
});

export const buildPromptPack = (config: GameConfig) => `# ${config.title} 생성 프롬프트 팩

## 게임 한 줄 설명
${config.theme} 테마의 뱀서류 자동 전투 게임. ${config.audience}가 바로 이해하고 플레이할 수 있어야 한다.

## 주인공 이미지
${config.hero}. 2D game sprite sheet, idle, walk, attack, hit, dash poses, clean chroma-key background.

## 공격 도구
${config.weapon}. 자동으로 가장 가까운 적을 조준한다. projectile sprite, pickup icon, upgrade icon을 함께 만든다.

## 몬스터
${config.enemies}. 4x4 enemy sprite sheet, varied silhouettes, readable at small size, cute but hostile.

## 배경
${config.background}. top-down arena background sectors, readable center, edge details, compatible parallax layers.

## 스토리
${config.story}

## 차별성
${config.uniqueness}

## 밸런스
난이도: ${getDifficulty(config.difficulty).label}
설명: ${getDifficulty(config.difficulty).description}
`;
