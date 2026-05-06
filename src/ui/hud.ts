import type { GameState, UpgradeChoice } from '../game/systems/types';
import {
  DEFAULT_GAME_CONFIG,
  RECOMMENDATIONS,
  buildPromptPack,
  type DifficultyId,
  type GameConfig,
} from '../game/config/gameConfig';

export type HudHandlers = {
  onStart: () => void;
  onApplyConfig: (config: GameConfig) => void;
  onPause: () => void;
  onRestart: () => void;
  onUpgrade: (id: string) => void;
};

export type HudApi = {
  update: (state: GameState) => void;
  destroy: () => void;
};

const formatTime = (seconds: number) => {
  const mins = Math.floor(seconds / 60).toString().padStart(2, '0');
  const secs = Math.floor(seconds % 60).toString().padStart(2, '0');
  return `${mins}:${secs}`;
};

const escapeHtml = (value: string) =>
  value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');

const optionButtons = (field: keyof GameConfig, values: string[]) =>
  values
    .map(
      (value) =>
        `<button class="suggestion-chip" type="button" data-suggest-field="${field}" data-suggest-value="${escapeHtml(
          value,
        )}">${escapeHtml(value)}</button>`,
    )
    .join('');

export const mountHud = (root: HTMLElement, handlers: HudHandlers): HudApi => {
  let draft: GameConfig = { ...DEFAULT_GAME_CONFIG };

  root.innerHTML = `
    <div class="hud-layer">
      <section class="hud hud-top-left" aria-label="생존 상태">
        <strong>생존</strong>
        <span data-wave>웨이브 01</span>
        <span data-time>00:00</span>
        <span>체력</span>
        <span class="meter hp" aria-hidden="true"><i data-hp></i></span>
      </section>
      <section class="hud hud-top-right" aria-label="플레이어 성장">
        <span data-level>레벨 1</span>
        <span>EXP</span>
        <span class="meter" aria-hidden="true"><i data-xp></i></span>
        <span data-score>점수 0</span>
      </section>
      <button class="pause-button" type="button" data-pause>일시정지</button>
      <aside class="controls-chip">WASD/방향키 이동 · 커피 자동 공격 · Space 커피 폭발 · P 일시정지 · 1/2/3 업그레이드</aside>
      <section class="overlay intro-overlay is-open" data-intro-overlay aria-label="게임 제작 인터뷰">
        <div class="intro-modal">
          <div class="intro-copy">
            <p class="eyebrow">AI Game Maker Interview</p>
            <h1 data-builder-title>${escapeHtml(draft.title)}</h1>
            <p data-builder-story>${escapeHtml(draft.story)}</p>
            <div class="intro-actions">
              <button class="start-button" type="button" data-start>설정 적용하고 시작</button>
              <button class="manual-button" type="button" data-manual-toggle aria-expanded="true" aria-controls="manual-panel">설문 접기</button>
              <button class="manual-button" type="button" data-copy-prompts>프롬프트 팩 복사</button>
            </div>
            <div class="keyboard-strip" aria-label="빠른 키 안내">
              <span><kbd>Enter</kbd> 시작</span>
              <span><kbd>M</kbd> 매뉴얼</span>
              <span><kbd>P</kbd> 일시정지</span>
            </div>
          </div>
          <aside class="manual-panel builder-panel" id="manual-panel" data-manual-panel>
            <h2>게임 제작 설문</h2>
            <div class="builder-grid">
              <label>
                <span>게임 제목</span>
                <input data-config-field="title" value="${escapeHtml(draft.title)}" />
              </label>
              <label>
                <span>누가 플레이하나요?</span>
                <input data-config-field="audience" value="${escapeHtml(draft.audience)}" />
              </label>
              <label>
                <span>테마</span>
                <input data-config-field="theme" value="${escapeHtml(draft.theme)}" />
                <div class="suggestion-row">${optionButtons('theme', RECOMMENDATIONS.themes)}</div>
              </label>
              <label>
                <span>주인공 이미지</span>
                <input data-config-field="hero" value="${escapeHtml(draft.hero)}" />
                <div class="suggestion-row">${optionButtons('hero', RECOMMENDATIONS.heroes)}</div>
              </label>
              <label>
                <span>공격 도구</span>
                <input data-config-field="weapon" value="${escapeHtml(draft.weapon)}" />
                <div class="suggestion-row">${optionButtons('weapon', RECOMMENDATIONS.weapons)}</div>
              </label>
              <label>
                <span>몬스터</span>
                <input data-config-field="enemies" value="${escapeHtml(draft.enemies)}" />
                <div class="suggestion-row">${optionButtons('enemies', RECOMMENDATIONS.enemies)}</div>
              </label>
              <label>
                <span>배경</span>
                <input data-config-field="background" value="${escapeHtml(draft.background)}" />
                <div class="suggestion-row">${optionButtons('background', RECOMMENDATIONS.backgrounds)}</div>
              </label>
              <label>
                <span>스토리텔링</span>
                <textarea data-config-field="story">${escapeHtml(draft.story)}</textarea>
              </label>
              <label>
                <span>나만의 차별성</span>
                <textarea data-config-field="uniqueness">${escapeHtml(draft.uniqueness)}</textarea>
                <div class="suggestion-row">${optionButtons('uniqueness', RECOMMENDATIONS.uniqueness)}</div>
              </label>
              <label>
                <span>난이도</span>
                <select data-config-field="difficulty">
                  <option value="easy">처음 만드는 사람용</option>
                  <option value="standard" selected>기본 뱀서류</option>
                  <option value="hard">하드코어 테스트</option>
                </select>
              </label>
            </div>
          </aside>
        </div>
      </section>
      <section class="overlay" data-upgrade-overlay aria-label="업그레이드 선택">
        <div class="modal">
          <div class="modal-head">
            <div>
              <h2>업그레이드 선택</h2>
              <p>AI싱크클럽 테디의 다음 커피 빌드를 고르세요.</p>
            </div>
            <p>1 / 2 / 3</p>
          </div>
          <div class="upgrade-grid" data-upgrade-grid></div>
        </div>
      </section>
      <section class="overlay" data-gameover-overlay aria-label="게임 오버">
        <div class="modal">
          <div class="modal-head">
            <div>
              <h1>세션 종료</h1>
              <p>코딩 도구 무리를 버티다 빌드가 멈췄습니다.</p>
            </div>
          </div>
          <div class="gameover-body">
            <div class="result-grid">
              <div><b>생존 시간</b><span data-final-time>00:00</span></div>
              <div><b>처치한 버그</b><span data-final-kills>0</span></div>
              <div><b>점수</b><span data-final-score>0</span></div>
            </div>
            <button class="restart-button" type="button" data-restart>다시 실행</button>
          </div>
        </div>
      </section>
    </div>
  `;

  let introOpen = true;
  let manualOpen = true;

  const pause = root.querySelector<HTMLButtonElement>('[data-pause]');
  const restart = root.querySelector<HTMLButtonElement>('[data-restart]');
  const start = root.querySelector<HTMLButtonElement>('[data-start]');
  const copyPrompts = root.querySelector<HTMLButtonElement>('[data-copy-prompts]');
  const manualToggle = root.querySelector<HTMLButtonElement>('[data-manual-toggle]');
  const introOverlay = root.querySelector<HTMLElement>('[data-intro-overlay]');
  const manualPanel = root.querySelector<HTMLElement>('[data-manual-panel]');
  pause?.addEventListener('click', handlers.onPause);
  restart?.addEventListener('click', handlers.onRestart);

  const syncIntro = () => {
    introOverlay?.classList.toggle('is-open', introOpen);
    manualPanel?.toggleAttribute('hidden', !manualOpen);
    if (manualToggle) {
      manualToggle.textContent = manualOpen ? '설문 접기' : '설문 열기';
      manualToggle.setAttribute('aria-expanded', String(manualOpen));
    }
  };

  const readDraft = () => {
    root.querySelectorAll<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>(
      '[data-config-field]',
    ).forEach((field) => {
      const key = field.dataset.configField as keyof GameConfig;
      if (key === 'difficulty') draft[key] = field.value as DifficultyId;
      else draft[key] = field.value;
    });
    root.querySelector('[data-builder-title]')!.textContent = draft.title;
    root.querySelector('[data-builder-story]')!.textContent = draft.story;
    return draft;
  };

  const startGame = () => {
    if (!introOpen) return;
    introOpen = false;
    syncIntro();
    handlers.onApplyConfig(readDraft());
    handlers.onStart();
    start?.blur();
  };

  const toggleManual = () => {
    manualOpen = !manualOpen;
    syncIntro();
  };

  start?.addEventListener('click', startGame);
  manualToggle?.addEventListener('click', toggleManual);
  copyPrompts?.addEventListener('click', async () => {
    const prompts = buildPromptPack(readDraft());
    await navigator.clipboard?.writeText(prompts);
    copyPrompts.textContent = '복사 완료';
    window.setTimeout(() => {
      copyPrompts.textContent = '프롬프트 팩 복사';
    }, 1200);
  });

  root.querySelectorAll<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>(
    '[data-config-field]',
  ).forEach((field) => {
    field.addEventListener('input', readDraft);
    field.addEventListener('change', readDraft);
  });

  root.querySelectorAll<HTMLButtonElement>('[data-suggest-field]').forEach((button) => {
    button.addEventListener('click', () => {
      const key = button.dataset.suggestField as keyof GameConfig;
      const value = button.dataset.suggestValue ?? '';
      const field = root.querySelector<HTMLInputElement | HTMLTextAreaElement>(
        `[data-config-field="${key}"]`,
      );
      if (!field) return;
      field.value = value;
      readDraft();
    });
  });

  const handleIntroKeys = (event: KeyboardEvent) => {
    if (!introOpen) return;
    const key = event.key.toLowerCase();
    if (key === 'enter') startGame();
    if (key === 'm') toggleManual();
    if (key !== 'tab') {
      event.preventDefault();
      event.stopImmediatePropagation();
    }
  };
  window.addEventListener('keydown', handleIntroKeys, { capture: true });

  const renderChoices = (choices: UpgradeChoice[]) => {
    const grid = root.querySelector<HTMLElement>('[data-upgrade-grid]');
    if (!grid) return;
    grid.innerHTML = choices
      .map(
        (choice, index) => `
          <button class="upgrade-card" type="button" data-upgrade="${choice.id}">
            <b>${index + 1}</b>
            <span>${choice.title}</span>
            <small>${choice.description}</small>
          </button>
        `,
      )
      .join('');
    grid.querySelectorAll<HTMLButtonElement>('[data-upgrade]').forEach((button) => {
      button.addEventListener('click', () => handlers.onUpgrade(button.dataset.upgrade ?? ''));
    });
  };

  return {
    update: (state: GameState) => {
      introOpen = state.status === 'ready';
      syncIntro();
      const hpPct = (state.player.hp / state.player.maxHp) * 100;
      const xpPct = (state.player.xp / state.player.xpToNext) * 100;
      root.querySelector('[data-wave]')!.textContent = `웨이브 ${state.wave
        .toString()
        .padStart(2, '0')}`;
      root.querySelector('[data-time]')!.textContent = formatTime(state.elapsed);
      root.querySelector('[data-level]')!.textContent = `레벨 ${state.player.level}`;
      root.querySelector('[data-score]')!.textContent = `점수 ${state.score}`;
      root.querySelector<HTMLElement>('[data-hp]')!.style.width = `${hpPct}%`;
      root.querySelector<HTMLElement>('[data-xp]')!.style.width = `${xpPct}%`;
      root.querySelector<HTMLButtonElement>('[data-pause]')!.textContent =
        state.status === 'paused' ? '계속하기' : '일시정지';
      if (state.status !== 'ready') {
        root.querySelector('[data-builder-title]')!.textContent = state.config.title;
        root.querySelector('[data-builder-story]')!.textContent = state.config.story;
      }

      const upgradeOverlay = root.querySelector<HTMLElement>('[data-upgrade-overlay]');
      const gameoverOverlay = root.querySelector<HTMLElement>('[data-gameover-overlay]');
      upgradeOverlay?.classList.toggle('is-open', state.status === 'levelup');
      gameoverOverlay?.classList.toggle('is-open', state.status === 'gameover');

      if (state.status === 'levelup') renderChoices(state.upgradeChoices);
      if (state.status === 'gameover') {
        root.querySelector('[data-final-time]')!.textContent = formatTime(state.elapsed);
        root.querySelector('[data-final-kills]')!.textContent = String(state.kills);
        root.querySelector('[data-final-score]')!.textContent = String(state.score);
      }
    },
    destroy: () => {
      window.removeEventListener('keydown', handleIntroKeys, { capture: true });
      root.innerHTML = '';
    },
  };
};
