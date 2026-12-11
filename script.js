const API_BASE = 'https://api.alvoradarace.com.br';

const PAGE_CONFIG = {
    eventDate: "2026-12-06T07:00:00-03:00",
    distanceA: 5,
    distanceB: 10
};

/* =====================================================
   INFORMAÇÕES PRINCIPAIS E COUNTDOWN
====================================================== */
function updateMainInfos() {
    const eventDate = new Date(PAGE_CONFIG.eventDate);
    const dayEl = document.getElementById("event-day");
    const monthEl = document.getElementById("event-month");
    const distanceAEl = document.getElementById("event-distance-a");
    const distanceBEl = document.getElementById("event-distance-b");

    if (!Number.isNaN(eventDate.getTime()) && dayEl && monthEl) {
        const monthLabel = eventDate.toLocaleDateString("pt-BR", { month: "short" }).replace(".", "").toUpperCase();
        dayEl.textContent = String(eventDate.getDate()).padStart(2, "0");
        monthEl.textContent = monthLabel;
    }

    if (distanceAEl) distanceAEl.textContent = String(PAGE_CONFIG.distanceA).padStart(2, "0");
    if (distanceBEl) distanceBEl.textContent = String(PAGE_CONFIG.distanceB).padStart(2, "0");
}

function updateCountdown() {
    const target = new Date(PAGE_CONFIG.eventDate).getTime();
    const daysEl = document.getElementById("days-left");
    const clockEl = document.getElementById("countdown-clock");

    if (Number.isNaN(target)) {
        if (daysEl) daysEl.querySelectorAll(".day-digit").forEach(d => d.textContent = "0");
        if (clockEl) clockEl.textContent = "00 : 00 : 00 : 00";
        return;
    }

    const now = Date.now();
    const diff = Math.max(target - now, 0);

    const days = Math.floor(diff / (24 * 60 * 60 * 1000));
    const hours = Math.floor((diff % (24 * 60 * 60 * 1000)) / (60 * 60 * 1000));
    const minutes = Math.floor((diff % (60 * 60 * 1000)) / (60 * 1000));
    const seconds = Math.floor((diff % (60 * 1000)) / 1000);

    const daysStr = String(days).padStart(2, "0");
    if (daysEl) {
        const digits = daysEl.querySelectorAll(".day-digit");
        if (digits.length === 2) {
            digits[0].textContent = daysStr[0];
            digits[1].textContent = daysStr[1];
        }
    }
    if (clockEl) {
        clockEl.textContent = [days, hours, minutes, seconds].map((value) => String(value).padStart(2, "0")).join(" : ");
    }
}

function initStagesAccordion() {
    const accordion = document.getElementById("stagesAccordion");
    const cards = document.querySelectorAll("[data-stage-card]");
    if (!accordion || cards.length === 0) return;

    function setActiveCard(activeCard) {
        let hasActive = false;
        cards.forEach((card) => {
            const isActive = card === activeCard;
            card.classList.toggle("is-active", isActive);
            card.setAttribute("aria-expanded", String(isActive));
            card.setAttribute("role", isActive ? "region" : "button");
            const extra = card.querySelector(".stage-extra");
            if (extra) extra.setAttribute("aria-hidden", String(!isActive));
            hasActive = hasActive || isActive;
        });
        accordion.classList.toggle("has-active", hasActive);
    }

    cards.forEach((card) => {
        card.addEventListener("click", (event) => {
            // Fechar: só pelo X (ou ESC). Clicar no texto/mapa/botões não fecha mais o card.
            if (event.target.closest(".stage-close")) {
                setActiveCard(null);
                return;
            }
            if (card.classList.contains("is-active")) return;
            setActiveCard(card);
            requestAnimationFrame(() => card.scrollIntoView({ behavior: "smooth", block: "nearest" }));
        });

        // Acessibilidade: abrir com Enter/Espaço quando o foco está no card fechado
        card.addEventListener("keydown", (event) => {
            if (event.target !== card || card.classList.contains("is-active")) return;
            if (event.key === "Enter" || event.key === " ") {
                event.preventDefault();
                setActiveCard(card);
            }
        });
    });

    document.addEventListener("keydown", (event) => {
        if (event.key === "Escape" && accordion.classList.contains("has-active")) setActiveCard(null);
    });
    setActiveCard(null);
}

updateMainInfos();
updateCountdown();
setInterval(updateCountdown, 1000);
function initRouteSelector() {
    const routeBtns = document.querySelectorAll(".stage-map-controls .route-btn");
    const mapIframe = document.getElementById("stageMapIframe");
    const externalLink = document.getElementById("routeExternalLink");

    if (!routeBtns.length || !mapIframe) return;

    routeBtns.forEach((btn) => {
        btn.addEventListener("click", (e) => {
            e.stopPropagation();
            const embedUrl = btn.getAttribute("data-embed");
            const shareUrl = btn.getAttribute("data-url");

            routeBtns.forEach((b) => b.classList.remove("is-active"));
            btn.classList.add("is-active");

            // Atualiza o iframe com o embed oficial do Google Maps
            if (embedUrl) {
                mapIframe.src = embedUrl;
            }

            // Atualiza o botão direto do Google Maps
            if (externalLink && shareUrl) {
                externalLink.href = shareUrl;
            }
        });
    });
}

initStagesAccordion();
initRouteSelector();

/* =====================================================
   CUPONS PROMOCIONAIS (LÓGICA DO MODAL)
====================================================== */
function formatCouponRemaining(ms) {
    const totalSeconds = Math.floor(Math.max(ms, 0) / 1000);
    return `${String(Math.floor(totalSeconds / 60)).padStart(2, '0')}:${String(totalSeconds % 60).padStart(2, '0')}`;
}

function launchCouponConfetti(container) {
    if (!container) return;
    container.innerHTML = '';
    const palette = ['#ef233c', '#ffb703', '#3a86ff', '#00b140', '#fb5607'];
    for (let i = 0; i < 52; i++) {
        const piece = document.createElement('span');
        piece.className = 'coupon-confetti-piece';
        piece.style.left = `${Math.random() * 100}%`;
        piece.style.backgroundColor = palette[Math.floor(Math.random() * palette.length)];
        piece.style.animationDelay = `${Math.random() * 180}ms`;
        piece.style.setProperty('--x', `${(Math.random() - 0.5) * 220}px`);
        piece.style.setProperty('--r', `${Math.random() * 720 - 360}deg`);
        container.appendChild(piece);
    }
    setTimeout(() => { container.innerHTML = ''; }, 1800);
}

const LOCAL_COUPON_STORAGE_KEY = 'alvorada_coupon_session_v1';
function getLocalCouponStore() {
    try {
        const parsed = JSON.parse(localStorage.getItem(LOCAL_COUPON_STORAGE_KEY) || 'null');
        if (!parsed || typeof parsed !== 'object' || !parsed.first || !parsed.first.expiresAt) throw new Error();
        if (!parsed.second) parsed.second = { startedAt: null, expiresAt: null, dismissed: false, clicked: false };
        if (!parsed.secondChanceDelayDays) parsed.secondChanceDelayDays = 5;
        return parsed;
    } catch {
        const now = Date.now();
        return { secondChanceDelayDays: 5, first: { startedAt: now, expiresAt: now + 600000, dismissed: false, clicked: false }, second: { startedAt: null, expiresAt: null, dismissed: false, clicked: false } };
    }
}
function saveLocalCouponStore(store) { localStorage.setItem(LOCAL_COUPON_STORAGE_KEY, JSON.stringify(store)); }
function updateLocalCouponSession(patch) {
    try {
        const store = getLocalCouponStore();
        store[patch.offerType === 'secondChance' ? 'second' : 'first'] = { ...store[patch.offerType === 'secondChance' ? 'second' : 'first'], ...patch };
        saveLocalCouponStore(store);
    } catch (e) { console.error(e); }
}

async function fetchCouponSession() {
    try {
        const res = await fetch(`${API_BASE}/api/coupon/session`);
        if (!res.ok) throw new Error();
        return await res.json();
    } catch { return null; } // Fallback para ignorar se servidor falhar
}

async function initCouponExperience() {
    const overlay = document.getElementById('couponOverlay');
    const sticky = document.getElementById('couponSticky');
    if (!overlay || !sticky) return;

    const payload = await fetchCouponSession();
    if (!payload || payload.status !== 'active' || !payload.enabled) return;

    let expiresAt = Number(payload.expiresAt) || (Date.now() + Math.max((parseInt(payload.durationMinutes) || 10) * 60000, 1));
    const totalMs = Math.max((parseInt(payload.durationMinutes) || 10) * 60000, 1);

    document.getElementById('couponCode').textContent = payload.code || 'ALVORADA10';
    document.getElementById('couponMessage').textContent = payload.message || 'Garanta seu desconto antes do tempo acabar.';
    document.getElementById('couponStickyMessage').textContent = payload.message || 'Seu desconto esta ativo. Toque para resgatar.';
    document.getElementById('couponRedeemBtn').textContent = payload.buttonText || 'Resgatar cupom';
    document.getElementById('couponStickyRedeemBtn').textContent = payload.buttonText || 'Resgatar cupom';

    if (payload.gradientStart && payload.gradientEnd) {
        const gradBase = `linear-gradient(90deg, ${payload.gradientStart} 0%, ${payload.gradientEnd} 100%)`;
        document.getElementById('couponRedeemBtn').style.background = `linear-gradient(120deg, ${payload.gradientStart} 0%, ${payload.gradientEnd} 100%)`;
        document.getElementById('couponProgress').style.background = gradBase;
        sticky.style.background = gradBase;
        document.getElementById('couponStickyProgress').style.background = gradBase;
        document.getElementById('couponStickyRedeemBtn').style.color = payload.gradientStart;
    }

    let intervalId = setInterval(() => {
        const remainingMs = Math.max(expiresAt - Date.now(), 0);
        const pct = Math.max(Math.min((remainingMs / totalMs) * 100, 100), 0);
        const text = formatCouponRemaining(remainingMs);
        document.getElementById('couponClock').textContent = text;
        document.getElementById('couponStickyClock').textContent = text;
        document.getElementById('couponProgress').style.width = `${pct}%`;
        document.getElementById('couponStickyProgress').style.width = `${pct}%`;
        if (remainingMs <= 0) { clearInterval(intervalId); overlay.classList.remove('is-open'); sticky.classList.remove('show'); }
    }, 1000);

    const openModal = () => { overlay.classList.add('is-open'); launchCouponConfetti(document.getElementById('couponConfetti')); };
    const closeAll = () => { overlay.classList.remove('is-open'); sticky.classList.remove('show'); };
    const notifyClose = () => { fetch(`${API_BASE}/api/coupon/close`, { method: 'POST' }).catch(e => e); };

    document.getElementById('couponCloseBtn').addEventListener('click', () => { overlay.classList.remove('is-open'); sticky.classList.add('show'); notifyClose(); });
    overlay.addEventListener('click', (e) => { if (e.target === overlay) { overlay.classList.remove('is-open'); sticky.classList.add('show'); notifyClose(); } });
    sticky.addEventListener('click', openModal);

    const redeemAction = () => {
        fetch(`${API_BASE}/api/coupon/redeem`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ source: 'landing' }) }).then(r => r.json()).then(data => {
            clearInterval(intervalId); closeAll(); window.open(data.ctaUrl || payload.ctaUrl, '_blank');
        }).catch(() => { clearInterval(intervalId); closeAll(); window.open(payload.ctaUrl, '_blank'); });
    };

    document.getElementById('couponRedeemBtn').addEventListener('click', redeemAction);
    document.getElementById('couponStickyRedeemBtn').addEventListener('click', (e) => { e.stopPropagation(); redeemAction(); });

    if (payload.dismissed) { sticky.classList.add('show'); }
    else { setTimeout(openModal, (payload.delaySeconds || 5) * 1000); }
}
document.addEventListener('DOMContentLoaded', initCouponExperience);

/* =====================================================
   CONFIGURAÇÕES DINÂMICAS E CLICK TRACKING DE CONVERSÃO (100% CORRIGIDO)
====================================================== */
document.addEventListener('DOMContentLoaded', () => {
    // 1. BUSCAR LINK GLOBAL DA API E CONFIGURAR BOTÕES (carrossel de fotos gerenciado pela galeria multi-etapas)
    fetch(`${API_BASE}/api/config?t=${Date.now()}`)
        .then(res => res.json())
        .then(data => {
            if (data.globalCtaUrl) {
                const headerLink = document.getElementById('headerCtaLink');
                const floatingLink = document.getElementById('floatingCtaLink');
                const urgencyLink = document.getElementById('urgencyCtaLink');

                if (headerLink) {
                    headerLink.href = data.globalCtaUrl;
                    headerLink.setAttribute('href', data.globalCtaUrl);
                }
                if (floatingLink) {
                    floatingLink.href = data.globalCtaUrl;
                    floatingLink.setAttribute('href', data.globalCtaUrl);
                }
                if (urgencyLink && (!data.urgencyConfig || !data.urgencyConfig.buttonLink || data.urgencyConfig.buttonLink.trim() === '')) {
                    urgencyLink.href = data.globalCtaUrl;
                    urgencyLink.setAttribute('href', data.globalCtaUrl);
                }

                // Garante que todos os botões principais de inscrição da página usem o Link Global
                document.querySelectorAll('.button-main .cta-primary').forEach(btn => {
                    btn.href = data.globalCtaUrl;
                    btn.setAttribute('href', data.globalCtaUrl);
                });
            }
            if (data.urgencyConfig) {
                const uEmoji = document.getElementById('urgencyEmoji');
                const uText = document.getElementById('urgencyText');
                const uBtnText = document.getElementById('urgencyBtnText');
                const urgencyLink = document.getElementById('urgencyCtaLink');

                if (uEmoji) uEmoji.textContent = data.urgencyConfig.emoji || '🔥';
                if (uText) uText.textContent = data.urgencyConfig.text || '87% do lote vendido. Aproveite agora!';
                if (uBtnText && data.urgencyConfig.buttonText) {
                    uBtnText.textContent = data.urgencyConfig.buttonText;
                }
                if (urgencyLink && data.urgencyConfig.buttonLink && data.urgencyConfig.buttonLink.trim() !== '') {
                    const customLink = data.urgencyConfig.buttonLink.trim();
                    urgencyLink.href = customLink;
                    urgencyLink.setAttribute('href', customLink);
                }
            }

            // Controle de visibilidade da pílula "X pessoas comprando agora"
            const liveBuyersPill = document.getElementById('liveBuyersPill');
            if (liveBuyersPill) {
                liveBuyersPill.style.display = (data.liveBuyersEnabled === false) ? 'none' : 'flex';
            }

            // Visual e Textos do Kit (troca caixa "Em breve" pela imagem personalizada + textos editáveis no Admin)
            const kv = data.kitVisual;
            const kitPlaceholderBox = document.getElementById('kitPlaceholderBox');
            const kitCustomImageWrap = document.getElementById('kitCustomImageWrap');
            const kitCustomImage = document.getElementById('kitCustomImage');
            if (kitPlaceholderBox && kitCustomImageWrap && kitCustomImage) {
                if (kv && kv.enabled && kv.imageUrl) {
                    const sizePx = Math.min(Math.max(parseInt(kv.sizePx, 10) || 380, 160), 900);
                    kitCustomImage.src = kv.imageUrl;
                    kitCustomImage.style.width = `${sizePx}px`;
                    kitPlaceholderBox.classList.add('hidden');
                    kitCustomImageWrap.classList.remove('hidden');
                } else {
                    kitCustomImageWrap.classList.add('hidden');
                    kitPlaceholderBox.classList.remove('hidden');
                }
            }

            if (kv && typeof kv === 'object') {
                const line1El = document.getElementById('kitTitleLine1');
                const breakEl = document.getElementById('kitTitleBreak');
                const line2El = document.getElementById('kitTitleLine2');
                const headingEl = document.getElementById('kitTitleHeading');
                const subtitleEl = document.getElementById('kitSubtitleText');
                const footerWrapEl = document.getElementById('kitFooterTextWrap');
                const footerTextEl = document.getElementById('kitFooterText');

                if (typeof kv.titleLine1 === 'string' && line1El) {
                    line1El.textContent = kv.titleLine1;
                }
                if (typeof kv.titleLine2 === 'string' && line2El) {
                    line2El.textContent = kv.titleLine2;
                }
                if (breakEl && line1El && line2El) {
                    breakEl.style.display = (line1El.textContent.trim() && line2El.textContent.trim()) ? '' : 'none';
                }
                if (headingEl && line1El && line2El) {
                    headingEl.style.display = (line1El.textContent.trim() || line2El.textContent.trim()) ? '' : 'none';
                }
                if (typeof kv.subtitle === 'string' && subtitleEl) {
                    const trimmedSub = kv.subtitle.trim();
                    if (!trimmedSub) {
                        subtitleEl.style.display = 'none';
                    } else {
                        subtitleEl.style.display = '';
                        const safeHtml = trimmedSub
                            .replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#039;' }[m]))
                            .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
                        subtitleEl.innerHTML = safeHtml;
                    }
                }
                if (typeof kv.footerText === 'string' && footerWrapEl && footerTextEl) {
                    const trimmedFooter = kv.footerText.trim();
                    if (!trimmedFooter) {
                        footerWrapEl.classList.add('hidden');
                    } else {
                        footerWrapEl.classList.remove('hidden');
                        footerTextEl.textContent = trimmedFooter;
                    }
                }
            }

            // Atualiza galeria de fotos para destacar sempre a última etapa concluída (ex: Leveza -> Vitalidade ao finalizar)
            if (typeof window.syncGalleryLatestStage === 'function') {
                const latestGalleryId = parseInt(data.galleryLatestStageId, 10) || 2;
                window.syncGalleryLatestStage(latestGalleryId);
            }

            // Aplica estado visual de Etapa Finalizada SOMENTE quando finalizado (ou em preview via URL)
            const isPreviewFinalized = window.location.search.includes('previewFinalizada=1');
            if (typeof window.applyStageFinalizedState === 'function') {
                window.applyStageFinalizedState(!!data.stageFinalized || isPreviewFinalized);
            }
        }).catch(err => {
            console.log('Erro ao buscar config', err);
            if (window.location.search.includes('previewFinalizada=1') && typeof window.applyStageFinalizedState === 'function') {
                window.applyStageFinalizedState(true);
            }
        });

    // 3. FAKE URGENCY (LOTE ACABANDO NUMEROS ALERT)
    const fakeUrgency = document.getElementById('fakeUrgencyCounter');
    if (fakeUrgency) {
        let currentCount = Math.floor(Math.random() * (19 - 8 + 1)) + 8;
        fakeUrgency.textContent = currentCount;
        const updateUrgency = () => {
            const pill = document.getElementById('liveBuyersPill');
            if (pill && pill.style.display === 'none') return;
            const delta = Math.floor(Math.random() * 5) - 2;
            currentCount = Math.min(Math.max(currentCount + delta, 4), 24);
            fakeUrgency.textContent = currentCount;
            const nextInterval = Math.floor(Math.random() * (90000 - 45000 + 1)) + 45000;
            setTimeout(updateUrgency, nextInterval);
        };
        setTimeout(updateUrgency, 45000);
    }

    // 4. REGISTRO GERAL DE CLIQUES CTA (CORRIGIDO CORS/KEEPALIVE)
    document.querySelectorAll('.track-cta-click').forEach(link => {
        link.addEventListener('click', function (e) {
            e.preventDefault();
            const urlDestino = this.href || this.getAttribute('href');

            let navigated = false;
            const goToPage = () => {
                if (!navigated && urlDestino && urlDestino !== '#') {
                    navigated = true;
                    window.location.href = urlDestino;
                }
            };

            // Pausa a navegação por 350ms para dar tempo do POST chegar no servidor sem ser cancelado
            setTimeout(goToPage, 350);

            // Adicione keepalive: true para o navegador não cancelar o request ao mudar de página
            const postOpts = { method: 'POST', keepalive: true };

            if (this.id === 'urgencyCtaLink') {
                Promise.all([
                    fetch(`${API_BASE}/api/click-cta`, postOpts),
                    fetch(`${API_BASE}/api/click-urgency`, postOpts)
                ]).finally(goToPage).catch(goToPage);
            } else {
                fetch(`${API_BASE}/api/click-cta`, postOpts).finally(goToPage).catch(goToPage);
            }
        });
    });
});

/* =====================================================
   GALERIA MULTI-ETAPAS (TOGGLE + COR SUAVE + FLIP 3D)
   & REAÇÕES PERSISTENTES POR ETAPA
====================================================== */
document.addEventListener('DOMContentLoaded', () => {
    const REACTION_API = `${API_BASE}/api/reactions`;
    const FLOOD_LIMIT = 25;
    const BLOCK_HOURS = 10;

    const GALLERY_STAGES = {
        equilibrio: {
            id: 1,
            key: 'equilibrio',
            name: 'Equilíbrio',
            title: 'A Etapa Equilíbrio foi inesquecível! 💚',
            subtitle: 'Confira momentos marcantes em Saquarema, deixe ou suba a sua reação!',
            accentColor: '#059669',
            borderTint: '#d1fae5',
            confettiColors: ['#10b981', '#34d399', '#fbbf24', '#ffffff'],
            photoCount: 138,
            folder: 'assets/fotos-equilibrio',
            prefix: 'fotos-equilibrio'
        },
        leveza: {
            id: 2,
            key: 'leveza',
            name: 'Leveza',
            title: 'A Etapa Leveza foi inesquecível! 💙',
            subtitle: 'Confira momentos marcantes em Cabo Frio, deixe ou suba a sua reação!',
            accentColor: '#2563eb',
            borderTint: '#dbeafe',
            confettiColors: ['#3b82f6', '#4469dd', '#38bdf8', '#facc15'],
            photoCount: 136,
            folder: 'assets/fotos-leveza',
            prefix: 'fotos-leveza'
        },
        vitalidade: {
            id: 3,
            key: 'vitalidade',
            name: 'Vitalidade',
            title: 'A Etapa Vitalidade foi inesquecível! ❤️',
            subtitle: 'Deixe sua reação enquanto preparamos os melhores cliques dessa etapa!',
            accentColor: '#eb0025',
            borderTint: '#fee2e2',
            confettiColors: ['#eb0025', '#f87171', '#facc15', '#ffffff'],
            photoCount: 0,
            folder: 'assets/fotos-vitalidade',
            prefix: 'fotos-vitalidade'
        },
        serenidade: {
            id: 4,
            key: 'serenidade',
            name: 'Serenidade',
            title: 'A Etapa Serenidade foi inesquecível! 💜',
            subtitle: 'Deixe sua reação enquanto preparamos os melhores cliques dessa etapa!',
            accentColor: '#6b2ac7',
            borderTint: '#ede9fe',
            confettiColors: ['#8b5cf6', '#6b2ac7', '#c084fc', '#ffffff'],
            photoCount: 0,
            folder: 'assets/fotos-serenidade',
            prefix: 'fotos-serenidade'
        },
        plenitude: {
            id: 5,
            key: 'plenitude',
            name: 'Plenitude',
            title: 'A Etapa Plenitude foi inesquecível! 🧡',
            subtitle: 'Deixe sua reação enquanto preparamos os melhores cliques dessa etapa!',
            accentColor: '#ef5a11',
            borderTint: '#ffedd5',
            confettiColors: ['#ef5a11', '#fb923c', '#facc15', '#ffffff'],
            photoCount: 0,
            folder: 'assets/fotos-plenitude',
            prefix: 'fotos-plenitude'
        }
    };

    const STAGE_LIST_BY_ID = [
        GALLERY_STAGES.equilibrio,
        GALLERY_STAGES.leveza,
        GALLERY_STAGES.vitalidade,
        GALLERY_STAGES.serenidade,
        GALLERY_STAGES.plenitude
    ];

    const urlParams = new URLSearchParams(window.location.search);
    const previewGalleryParam = parseInt(urlParams.get('previewGaleria'), 10);
    let currentLatestStageId = (previewGalleryParam >= 2 && previewGalleryParam <= 5) ? previewGalleryParam : 2;
    let activeStageKey = STAGE_LIST_BY_ID[currentLatestStageId - 1]?.key || 'leveza';

    let reactionsByStage = {
        equilibrio: [],
        leveza: [],
        vitalidade: [],
        serenidade: [],
        plenitude: []
    };
    let pendingByStage = {
        equilibrio: {},
        leveza: {},
        vitalidade: {},
        serenidade: {},
        plenitude: {}
    };

    let globalFloodLevel = parseInt(localStorage.getItem('alvorada_flood_level') || '0');
    let syncTimeout = null;
    let meterTimeout = null;
    let flipMidTimer = null;
    let flipEndTimer = null;
    let isMeterVisible = false;

    const galleryBanner = document.getElementById('equilibrio-banner');
    const toggleContainer = document.getElementById('galleryStageToggle');
    const titleEl = document.getElementById('galleryStageTitle');
    const subtitleEl = document.getElementById('galleryStageSubtitle');
    const marqueeWrapper = document.getElementById('galleryMarqueeWrapper');
    const marqueeContainer = document.querySelector('.equilibrio-marquee-container');
    const track1 = document.getElementById('marquee-track-1');
    const track2 = document.getElementById('marquee-track-2');
    const comingSoonState = document.getElementById('galleryComingSoonState');
    const comingSoonHeading = document.getElementById('galleryComingSoonHeading');
    const comingSoonDesc = document.getElementById('galleryComingSoonDesc');

    const reactBtn = document.getElementById('mainReactBtn');
    const popover = document.getElementById('reactionPopover');
    const historyContainer = document.getElementById('reactionHistory');

    const hypeMeter = document.getElementById('cursorHypeMeter');
    const hypeEmoji = document.getElementById('hypeEmoji');
    const hypeCount = document.getElementById('hypeCount');
    const hypeBarFill = document.getElementById('hypeBarFill');
    const instaLink = document.getElementById('instaFloatLink');

    let mouseX = 0; let mouseY = 0;

    function showCustomToast(message, isError = false) {
        const toast = document.getElementById('successToast');
        if (toast) {
            toast.textContent = message;
            toast.style.backgroundColor = isError ? '#ef4444' : '#10b981';
            toast.classList.add('show');
            setTimeout(() => toast.classList.remove('show'), 4000);
        }
    }

    function isUserBlocked() {
        const blockUntil = localStorage.getItem('alvorada_reaction_block');
        return (blockUntil && Date.now() < parseInt(blockUntil));
    }

    function getAvailableStages(latestId) {
        const clamped = Math.min(Math.max(parseInt(latestId, 10) || 2, 1), 5);
        const list = [];
        for (let id = clamped; id >= 1; id--) {
            const st = STAGE_LIST_BY_ID[id - 1];
            if (st) list.push(st);
        }
        return list;
    }

    function buildPhotosHtml(stage) {
        if (!stage || stage.photoCount <= 0) return '';
        let html = '';
        for (let i = 1; i <= stage.photoCount; i++) {
            const priority = i <= 8 ? '' : 'fetchpriority="low"';
            html += `<img src="${stage.folder}/${stage.prefix} (${i}).webp" alt="Momento ${stage.name} ${i}" decoding="async" ${priority}>`;
        }
        return html;
    }

    function applyStageVisuals(stage) {
        if (!stage) return;

        // 1. Cross-fade suave da cor de fundo
        if (galleryBanner) {
            galleryBanner.setAttribute('data-active-stage', stage.key);
            galleryBanner.querySelectorAll('.gallery-bg-layer').forEach(layer => {
                layer.classList.toggle('is-visible', layer.getAttribute('data-bg-stage') === stage.key);
            });
        }

        // 2. Atualiza destaque no toggle
        if (toggleContainer) {
            toggleContainer.querySelectorAll('.gallery-toggle-btn').forEach(btn => {
                const isActive = btn.getAttribute('data-stage') === stage.key;
                btn.classList.toggle('is-active', isActive);
                btn.setAttribute('aria-selected', String(isActive));
            });
        }

        // 3. Atualiza cor do botão "Reagir" suavemente
        if (reactBtn) {
            reactBtn.style.color = stage.accentColor;
            reactBtn.style.borderColor = stage.borderTint;
        }
    }

    function populateStageContent(stage) {
        if (!stage) return;

        if (titleEl) titleEl.textContent = stage.title;
        if (subtitleEl) subtitleEl.textContent = stage.subtitle;

        if (stage.photoCount > 0) {
            if (comingSoonState) comingSoonState.classList.add('hidden');
            if (marqueeWrapper) marqueeWrapper.classList.remove('hidden');

            if (track1 && track2) {
                const html = buildPhotosHtml(stage);
                track1.innerHTML = html;
                track2.innerHTML = html;
                const tempoTotal = (stage.photoCount * 5) + 's';
                track1.style.animationDuration = tempoTotal;
                track2.style.animationDuration = tempoTotal;
            }
        } else {
            if (marqueeWrapper) marqueeWrapper.classList.add('hidden');
            if (comingSoonState) {
                comingSoonState.classList.remove('hidden');
                // Re-dispara a animação de flip do card
                const card = comingSoonState.querySelector('.gallery-coming-soon-card');
                if (card) {
                    card.style.animation = 'none';
                    void card.offsetWidth;
                    card.style.animation = '';
                }
            }
            if (comingSoonHeading) {
                comingSoonHeading.textContent = 'As fotos estão saindo do forno, já já estarão aqui!';
            }
            if (comingSoonDesc) {
                comingSoonDesc.textContent = `A Etapa ${stage.name} acabou de rolar e estamos selecionando os melhores cliques! Enquanto isso, deixe sua reação abaixo ou reveja as fotos das etapas anteriores no seletor acima.`;
            }
        }
    }

    function switchGalleryStage(stageKey, animate = true) {
        const nextStage = GALLERY_STAGES[stageKey];
        if (!nextStage) return;

        // Salva imediatamente qualquer lote pendente da etapa anterior antes de trocar
        if (activeStageKey && activeStageKey !== stageKey) {
            syncToDatabase(activeStageKey);
        }

        const isSameStage = activeStageKey === stageKey;
        activeStageKey = stageKey;

        applyStageVisuals(nextStage);
        renderReactionUI();

        if (!animate || isSameStage) {
            populateStageContent(nextStage);
            return;
        }

        clearTimeout(flipMidTimer);
        clearTimeout(flipEndTimer);

        const hadMarqueeVisible = marqueeWrapper && !marqueeWrapper.classList.contains('hidden');

        if (hadMarqueeVisible && marqueeContainer) {
            marqueeContainer.classList.remove('is-flipping-in', 'is-flipping-in-prep');
            marqueeContainer.classList.add('is-flipping-out');
        }
        if (titleEl) titleEl.style.opacity = '0.25';
        if (subtitleEl) subtitleEl.style.opacity = '0.25';

        flipMidTimer = setTimeout(() => {
            populateStageContent(nextStage);

            if (titleEl) titleEl.style.opacity = '1';
            if (subtitleEl) subtitleEl.style.opacity = '1';

            if (nextStage.photoCount > 0 && marqueeContainer) {
                marqueeContainer.classList.remove('is-flipping-out');
                marqueeContainer.classList.add('is-flipping-in-prep');
                void marqueeContainer.offsetWidth; // força reflow antes do flip-in
                marqueeContainer.classList.remove('is-flipping-in-prep');
                marqueeContainer.classList.add('is-flipping-in');

                flipEndTimer = setTimeout(() => {
                    marqueeContainer.classList.remove('is-flipping-in');
                }, 520);
            } else if (marqueeContainer) {
                marqueeContainer.classList.remove('is-flipping-out', 'is-flipping-in-prep', 'is-flipping-in');
            }
        }, hadMarqueeVisible ? 290 : 80);
    }

    function renderStageToggle(latestId) {
        if (!toggleContainer) return;
        const stages = getAvailableStages(latestId);

        toggleContainer.innerHTML = stages.map(st => {
            const isActive = st.key === activeStageKey;
            const soonBadge = st.photoCount === 0
                ? '<span class="gallery-toggle-soon-tag">Em breve</span>'
                : '';
            return `
                <button type="button"
                    class="gallery-toggle-btn ${isActive ? 'is-active' : ''}"
                    role="tab"
                    aria-selected="${isActive}"
                    data-stage="${st.key}"
                    style="--stage-accent: ${st.accentColor};">
                    <span class="gallery-toggle-dot"></span>
                    <span>${st.name}</span>
                    ${soonBadge}
                </button>
            `;
        }).join('');

        toggleContainer.querySelectorAll('.gallery-toggle-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                const key = btn.getAttribute('data-stage');
                if (key && key !== activeStageKey) {
                    switchGalleryStage(key, true);
                }
            });
        });
    }

    window.syncGalleryLatestStage = function (latestStageId) {
        const clamped = Math.min(Math.max(parseInt(latestStageId, 10) || 2, 2), 5);
        const effectiveId = (previewGalleryParam >= 2 && previewGalleryParam <= 5) ? previewGalleryParam : clamped;
        if (effectiveId === currentLatestStageId && toggleContainer && toggleContainer.children.length > 0) return;

        currentLatestStageId = effectiveId;
        const primaryStage = STAGE_LIST_BY_ID[effectiveId - 1] || GALLERY_STAGES.leveza;
        activeStageKey = primaryStage.key;
        renderStageToggle(effectiveId);
        switchGalleryStage(primaryStage.key, false);
    };

    document.addEventListener('mousemove', (e) => {
        mouseX = e.clientX; mouseY = e.clientY;
        if (isMeterVisible && hypeMeter) {
            hypeMeter.style.transform = `translate(${mouseX + 15}px, ${mouseY + 15}px)`;
        }
    });

    if (reactBtn && popover) {
        reactBtn.addEventListener('click', (e) => { e.stopPropagation(); popover.classList.toggle('hidden'); });
        document.addEventListener('click', () => popover.classList.add('hidden'));

        document.querySelectorAll('.emoji-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.stopPropagation();
                handleInteraction(e.target.dataset.emoji);
                popover.classList.add('hidden');
            });
        });
    }

    if (instaLink) {
        instaLink.addEventListener('click', () => {
            fetch(`${API_BASE}/api/instagram-click`, { method: 'POST' }).catch(() => { });
        });
    }

    async function fetchAllReactions() {
        try {
            const res = await fetch(`${REACTION_API}?all=1&t=${Date.now()}`);
            if (!res.ok) return;
            const payload = await res.json();
            if (Array.isArray(payload)) {
                // Compatibilidade caso servidor antigo retorne apenas array simples
                reactionsByStage.equilibrio = payload;
            } else if (payload && typeof payload === 'object') {
                Object.keys(reactionsByStage).forEach(key => {
                    if (Array.isArray(payload[key])) reactionsByStage[key] = payload[key];
                });
            }
            renderReactionUI();
        } catch (e) { console.error(e); }
    }

    function handleInteraction(emoji) {
        if (isUserBlocked()) {
            showCustomToast("Uau! Descansa um pouco! Aguardamos essa mesma animação na próxima etapa!", true);
            return;
        }

        const stageKey = activeStageKey || 'leveza';
        if (!pendingByStage[stageKey]) pendingByStage[stageKey] = {};
        pendingByStage[stageKey][emoji] = (pendingByStage[stageKey][emoji] || 0) + 1;

        globalFloodLevel++;
        localStorage.setItem('alvorada_flood_level', globalFloodLevel);

        animateFloatingEmoji(emoji);
        renderReactionUI();

        if (hypeMeter) {
            isMeterVisible = true;
            hypeMeter.classList.remove('opacity-0');
            hypeMeter.style.transform = `translate(${mouseX + 15}px, ${mouseY + 15}px)`;
            hypeEmoji.textContent = emoji;
            hypeCount.textContent = `${globalFloodLevel}/${FLOOD_LIMIT}`;
            hypeBarFill.style.width = `${Math.min((globalFloodLevel / FLOOD_LIMIT) * 100, 100)}%`;

            clearTimeout(meterTimeout);
            meterTimeout = setTimeout(() => { hypeMeter.classList.add('opacity-0'); isMeterVisible = false; }, 3000);
        }

        if (globalFloodLevel >= FLOOD_LIMIT) {
            triggerEpicExplosion(emoji);
            localStorage.setItem('alvorada_reaction_block', Date.now() + (BLOCK_HOURS * 60 * 60 * 1000));
            globalFloodLevel = 0;
            localStorage.setItem('alvorada_flood_level', '0');
            if (hypeMeter) { hypeMeter.classList.add('opacity-0'); isMeterVisible = false; }
            showCustomToast("BOOOM! Você estourou o hypeômetro da Alvorada Race! 🚀", false);
        }

        clearTimeout(syncTimeout);
        syncTimeout = setTimeout(() => syncToDatabase(stageKey), 1500);

        const instaFloat = document.getElementById('instaInviteContainer');
        if (instaFloat && instaFloat.classList.contains('hidden')) {
            instaFloat.classList.remove('hidden');
            setTimeout(() => {
                instaFloat.classList.remove('opacity-0', 'translate-y-8');
                instaFloat.classList.add('opacity-100', 'translate-y-0');
            }, 50);
        }
    }

    function renderReactionUI() {
        if (!historyContainer) return;
        historyContainer.innerHTML = '';

        const stageKey = activeStageKey || 'leveza';
        const serverList = reactionsByStage[stageKey] || [];
        const pendingMap = pendingByStage[stageKey] || {};
        const globalCounts = new Map();

        serverList.forEach(r => {
            const serverCount = r.count || 1;
            if (globalCounts.has(r.emoji)) globalCounts.get(r.emoji).count += serverCount;
            else globalCounts.set(r.emoji, { emoji: r.emoji, count: serverCount });
        });

        for (const [emj, pending] of Object.entries(pendingMap)) {
            if (pending > 0) {
                if (globalCounts.has(emj)) globalCounts.get(emj).count += pending;
                else globalCounts.set(emj, { emoji: emj, count: pending });
            }
        }

        Array.from(globalCounts.values()).forEach(g => {
            const bubble = document.createElement('div');
            bubble.className = 'reaction-bubble';
            bubble.title = "Clique para bombar o Hype!";
            bubble.onclick = (e) => { e.stopPropagation(); handleInteraction(g.emoji); };
            const countHtml = g.count > 1 ? `<span class="text-[12px] font-bold bg-black/60 text-white rounded-full px-2 py-0.5">${g.count}</span>` : '';
            bubble.innerHTML = `<div class="bubble-content"><span>${g.emoji}</span>${countHtml}</div>`;
            historyContainer.appendChild(bubble);
        });
    }

    async function syncToDatabase(stageKey = activeStageKey) {
        const batch = { ...(pendingByStage[stageKey] || {}) };
        pendingByStage[stageKey] = {};

        for (const [emoji, count] of Object.entries(batch)) {
            if (count > 0) {
                // Atualiza cache local imediatamente para não piscar ao trocar de etapa
                const list = reactionsByStage[stageKey] || (reactionsByStage[stageKey] = []);
                const existing = list.find(r => r.emoji === emoji);
                if (existing) existing.count = (existing.count || 0) + count;
                else list.push({ id: Date.now().toString(), emoji, count });

                try {
                    await fetch(REACTION_API, {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ emoji, count, stage: stageKey })
                    });
                } catch (e) { }
            }
        }
    }

    function animateFloatingEmoji(emoji, isExplosion = false) {
        const container = document.getElementById('floatingEmojis');
        if (!container) return;
        const el = document.createElement('div');
        el.textContent = emoji;
        if (isExplosion) {
            el.className = 'absolute bottom-20 text-6xl animate-float-up pointer-events-none drop-shadow-2xl z-50';
            el.style.left = Math.random() * 100 + '%';
            el.style.animationDuration = (Math.random() * 1.5 + 1) + 's';
        } else {
            el.className = 'absolute bottom-5 text-5xl animate-float-up opacity-0 pointer-events-none drop-shadow-lg z-40';
            el.style.left = Math.random() * 80 + 10 + '%';
        }
        container.appendChild(el);
        setTimeout(() => el.remove(), 3000);
    }

    function triggerEpicExplosion(emoji) {
        const st = GALLERY_STAGES[activeStageKey] || GALLERY_STAGES.leveza;
        try { confetti({ particleCount: 150, spread: 120, origin: { y: 0.6 }, zIndex: 99999, colors: st.confettiColors }); } catch (e) { }
        for (let i = 0; i < 30; i++) { setTimeout(() => animateFloatingEmoji(emoji, true), i * 40); }
    }

    // Efeito de Câmera Lenta no Carrossel
    if (marqueeContainer) {
        marqueeContainer.addEventListener('mouseenter', () => { document.querySelectorAll('.equilibrio-marquee').forEach(m => m.getAnimations().forEach(anim => anim.playbackRate = 0.2)); });
        marqueeContainer.addEventListener('mouseleave', () => { document.querySelectorAll('.equilibrio-marquee').forEach(m => m.getAnimations().forEach(anim => anim.playbackRate = 1)); });
    }

    // Lightbox Visualizador de Imagens (com delegação de evento para funcionar após qualquer troca de etapa)
    const lightbox = document.getElementById('imageLightbox');
    const lightboxImg = document.getElementById('lightboxImg');
    const closeLightbox = document.getElementById('closeLightbox');

    if (lightbox && lightboxImg && marqueeContainer) {
        marqueeContainer.addEventListener('click', (e) => {
            const img = e.target.closest('img');
            if (!img) return;
            lightboxImg.src = img.src;
            lightbox.classList.remove('hidden'); lightbox.classList.add('flex');
            setTimeout(() => { lightbox.classList.remove('opacity-0'); lightboxImg.classList.remove('scale-95'); lightboxImg.classList.add('scale-100'); }, 10);
            document.body.style.overflow = 'hidden';
        });

        const fecharLightbox = () => {
            lightbox.classList.add('opacity-0'); lightboxImg.classList.add('scale-95'); lightboxImg.classList.remove('scale-100');
            setTimeout(() => { lightbox.classList.add('hidden'); lightbox.classList.remove('flex'); document.body.style.overflow = ''; }, 300);
        };
        if (closeLightbox) closeLightbox.addEventListener('click', fecharLightbox);
        lightbox.addEventListener('click', (e) => { if (e.target === lightbox) fecharLightbox(); });
    }

    // Inicializa Galeria imediatamente (Leveza em 1º, Equilíbrio em 2º) e carrega reações de todas as etapas
    renderStageToggle(currentLatestStageId);
    switchGalleryStage(activeStageKey, false);
    fetchAllReactions();

    /* =====================================================
       FORMULÁRIOS DE PARTICIPAÇÃO: ETAPA VITALIDADE + POPUP VIP
       (Sincroniza sanfona, seção externa e popup de entrada)
    ====================================================== */
    const VIT_SUBMITTED_KEY = 'alvorada_vitalidade_submitted';
    const VIT_VIP_DISMISSED_KEY = 'alvorada_vitalidade_vip_dismissed';
    const WPP_FLOAT_NEVER_KEY = 'alvorada_wpp_float_never';
    const VIT_LEAD_ID_KEY = 'alvorada_vitalidade_lead_id';
    const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    const VALID_BR_DDDS = new Set([
        11, 12, 13, 14, 15, 16, 17, 18, 19,
        21, 22, 24, 27, 28,
        31, 32, 33, 34, 35, 37, 38,
        41, 42, 43, 44, 45, 46, 47, 48, 49,
        51, 53, 54, 55,
        61, 62, 63, 64, 65, 66, 67, 68, 69,
        71, 73, 74, 75, 77, 79,
        81, 82, 83, 84, 85, 86, 87, 88, 89,
        91, 92, 93, 94, 95, 96, 97, 98, 99
    ]);

    function normalizeBrMobileDigits(rawValue, allowOverflow = false) {
        const trimmed = String(rawValue || '').trim();
        let digits = trimmed.replace(/\D/g, '');

        // Normaliza prefixo internacional +55 / 0055 / 55 (12-13 dígitos)
        if (/^(\+|00)\s*55/.test(trimmed)) {
            if (trimmed.startsWith('00')) digits = digits.slice(2);
            if (digits.startsWith('55')) digits = digits.slice(2);
        } else if (digits.startsWith('55') && digits.length >= 12 && digits.length <= 13) {
            digits = digits.slice(2);
        }

        // Remove zero à esquerda antes do DDD (ex: 021 9...)
        if (digits.startsWith('0') && digits.length === 12) {
            digits = digits.slice(1);
        }

        return allowOverflow ? digits.slice(0, 15) : digits.slice(0, 11);
    }

    function formatBrMobileMask(digits) {
        if (!digits) return '';
        if (digits.length > 7) {
            return `(${digits.slice(0, 2)}) ${digits.slice(2, 7)}-${digits.slice(7)}`;
        }
        if (digits.length > 2) {
            return `(${digits.slice(0, 2)}) ${digits.slice(2)}`;
        }
        return `(${digits}`;
    }

    function validateFullName(rawName) {
        const cleaned = String(rawName || '').trim().replace(/\s+/g, ' ');
        if (!cleaned) {
            return { valid: false, error: 'Informe seu nome e sobrenome.' };
        }
        if (/\d/.test(cleaned)) {
            return { valid: false, error: 'O nome não deve conter números.' };
        }
        const parts = cleaned.split(' ').filter(Boolean);
        if (parts.length < 2) {
            return { valid: false, error: 'Informe nome e sobrenome completos.' };
        }
        const firstPart = parts[0];
        const lastPart = parts[parts.length - 1];
        const letterRegex = /^[A-Za-zÀ-ÖØ-öø-ÿ'-]{2,}$/;
        if (!letterRegex.test(firstPart) || !letterRegex.test(lastPart)) {
            return { valid: false, error: 'Digite um nome e sobrenome válidos.' };
        }
        return { valid: true, error: '', value: cleaned };
    }

    function validateBrMobile(rawValue) {
        const digits = normalizeBrMobileDigits(rawValue, true);
        if (!digits.length) {
            return { valid: false, error: 'Informe seu número de celular com DDD.', digits };
        }
        if (digits.length > 11) {
            return { valid: false, error: 'Quantidade de dígitos incorreta. O celular deve ter exatamente 11 dígitos.', digits };
        }
        if (digits.length >= 2) {
            const ddd = Number(digits.slice(0, 2));
            if (!VALID_BR_DDDS.has(ddd)) {
                return { valid: false, error: 'DDD inválido. Informe um DDD brasileiro válido.', digits };
            }
        }
        if (digits.length >= 3) {
            const firstSubscriberDigit = digits[2];
            if (/^[2-5]$/.test(firstSubscriberDigit)) {
                return { valid: false, error: 'Telefones fixos não são aceitos. Informe um celular começando com 9.', digits };
            }
            if (firstSubscriberDigit !== '9') {
                return { valid: false, error: 'Número inválido. O celular deve começar com 9 após o DDD.', digits };
            }
        }
        if (digits.length < 11) {
            return { valid: false, error: 'Número incompleto. Digite os 11 dígitos no formato (DD) 9XXXX-XXXX.', digits };
        }
        return { valid: true, error: '', digits, formatted: formatBrMobileMask(digits) };
    }

    function validateEmailValue(rawEmail) {
        const cleaned = String(rawEmail || '').trim();
        if (!cleaned) {
            return { valid: false, error: 'Informe seu endereço de e-mail.' };
        }
        if (!EMAIL_REGEX.test(cleaned)) {
            return { valid: false, error: 'Informe um endereço de e-mail válido.' };
        }
        return { valid: true, error: '', value: cleaned };
    }

    const vitFormControllers = [];

    function fireRedVipConfetti(isSubmission = false) {
        if (typeof confetti !== 'function') return;
        const redPalette = ['#eb0025', '#ff1e42', '#dc2626', '#ff4d6d', '#991b1b', '#ffffff'];
        try {
            if (isSubmission) {
                confetti({
                    particleCount: 95,
                    spread: 85,
                    origin: { y: 0.6 },
                    colors: redPalette,
                    zIndex: 100005
                });
                return;
            }
            confetti({
                particleCount: 55,
                angle: 60,
                spread: 62,
                origin: { x: 0.08, y: 0.65 },
                colors: redPalette,
                zIndex: 100005
            });
            confetti({
                particleCount: 55,
                angle: 120,
                spread: 62,
                origin: { x: 0.92, y: 0.65 },
                colors: redPalette,
                zIndex: 100005
            });
            setTimeout(() => {
                try {
                    confetti({
                        particleCount: 45,
                        spread: 95,
                        origin: { x: 0.5, y: 0.32 },
                        colors: redPalette,
                        zIndex: 100005
                    });
                } catch (err) { }
            }, 220);
        } catch (err) { }
    }

    /* -----------------------------------------------------
       FLOAT DO GRUPO DO WHATSAPP (para quem já enviou o cadastro)
       - "×" fecha só nesta visita (volta a aparecer ao reentrar)
       - "Não mostrar mais" dispensa para sempre (localStorage)
       - Não aparece enquanto o popup VIP estiver aberto
    ----------------------------------------------------- */
    const wppFloat = document.getElementById('wppGroupFloat');
    let wppFormSubmitted = false;
    let wppFloatReady = false;
    let wppFloatClosedThisVisit = false;
    let wppFloatNeverShow = false;
    try { wppFloatNeverShow = localStorage.getItem(WPP_FLOAT_NEVER_KEY) === '1'; } catch (err) { }

    function refreshWppFloat() {
        if (!wppFloat) return;
        const vipEl = document.getElementById('vitalidadeVipOverlay');
        const vipOpen = !!(vipEl && vipEl.classList.contains('is-open'));
        const shouldShow = wppFloatReady && wppFormSubmitted && !wppFloatClosedThisVisit && !wppFloatNeverShow && !vipOpen;
        wppFloat.classList.toggle('is-visible', shouldShow);
        wppFloat.setAttribute('aria-hidden', shouldShow ? 'false' : 'true');
        wppFloat.querySelectorAll('a, button').forEach(el => {
            if (shouldShow) el.removeAttribute('tabindex'); else el.setAttribute('tabindex', '-1');
        });
    }

    if (wppFloat) {
        wppFloat.querySelector('[data-wpp-float-close]')?.addEventListener('click', () => {
            wppFloatClosedThisVisit = true;
            refreshWppFloat();
        });
        wppFloat.querySelector('[data-wpp-float-never]')?.addEventListener('click', () => {
            wppFloatNeverShow = true;
            try { localStorage.setItem(WPP_FLOAT_NEVER_KEY, '1'); } catch (err) { }
            refreshWppFloat();
        });
    }
    setTimeout(() => { wppFloatReady = true; refreshWppFloat(); }, 1200);

    // Contador único de cliques no botão do grupo (popup, formulários e float)
    document.addEventListener('click', (e) => {
        const link = e.target.closest ? e.target.closest('[data-wpp-group]') : null;
        if (!link) return;
        let leadId = '';
        try { leadId = localStorage.getItem(VIT_LEAD_ID_KEY) || ''; } catch (err) { }
        fetch(`${API_BASE}/api/whatsapp-group-click`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ leadId }),
            keepalive: true
        }).catch(() => { });
    });

    function setAllVitalidadeFormsState(isSubmitted) {
        wppFormSubmitted = !!isSubmitted;
        refreshWppFloat();
        vitFormControllers.forEach(ctrl => ctrl.setSubmittedState(isSubmitted));
        const vipNeverWrap = document.querySelector('#vitalidadeVipOverlay .vip-never-wrap');
        if (vipNeverWrap) {
            vipNeverWrap.style.display = isSubmitted ? 'none' : '';
        }
    }

    document.querySelectorAll('[data-vitalidade-form]').forEach(vitForm => {
        const card = vitForm.closest('.vitalidade-form-card') || vitForm.parentElement;
        const vitName = vitForm.querySelector('[data-vit-name]');
        const vitPhone = vitForm.querySelector('[data-vit-phone]');
        const vitEmail = vitForm.querySelector('[data-vit-email]');
        const vitCheck = vitForm.querySelector('[data-vit-confirm]');
        const vitError = vitForm.querySelector('[data-vit-error]');
        const vitSubmitBtn = vitForm.querySelector('[data-vit-submit]');
        const vitSuccess = card ? card.querySelector('[data-vit-success]') : null;
        const vitResetBtn = card ? card.querySelector('[data-vit-reset]') : null;
        const requireComplete = vitForm.getAttribute('data-require-complete') === 'true';

        let isSubmitting = false;

        function setFieldError(fieldKey, msg) {
            const errEl = vitForm.querySelector(`[data-vit-field-error="${fieldKey}"]`);
            const wrapEl = vitForm.querySelector(`[data-vit-wrap="${fieldKey}"]`);
            if (errEl) {
                errEl.textContent = msg || '';
                errEl.classList.toggle('show', !!msg);
            }
            if (wrapEl) {
                wrapEl.classList.toggle('is-invalid', !!msg);
            }
        }

        function clearAllFieldErrors() {
            ['name', 'phone', 'email'].forEach(k => setFieldError(k, ''));
            showVitError('');
        }

        function isFormValid() {
            return (
                validateFullName(vitName?.value).valid &&
                validateBrMobile(vitPhone?.value).valid &&
                validateEmailValue(vitEmail?.value).valid &&
                !!vitCheck?.checked
            );
        }

        function updateSubmitAvailability() {
            if (!vitSubmitBtn) return;
            if (isSubmitting) {
                vitSubmitBtn.disabled = true;
                return;
            }
            if (requireComplete) {
                vitSubmitBtn.disabled = !isFormValid();
            } else {
                vitSubmitBtn.disabled = false;
            }
        }

        if (vitPhone) {
            vitPhone.addEventListener('paste', (e) => {
                const pastedText = (e.clipboardData || window.clipboardData)?.getData('text');
                if (typeof pastedText !== 'string') return;
                e.preventDefault();
                const digits = normalizeBrMobileDigits(pastedText, true);
                vitPhone.value = formatBrMobileMask(digits);
                // Não exibe erro durante digitação/colagem; apenas limpa erro antigo e atualiza botão
                setFieldError('phone', '');
                showVitError('');
                updateSubmitAvailability();
            });

            vitPhone.addEventListener('input', () => {
                const digits = normalizeBrMobileDigits(vitPhone.value, false);
                vitPhone.value = formatBrMobileMask(digits);
                // Não mostrar erros enquanto estiver digitando
                setFieldError('phone', '');
                showVitError('');
                updateSubmitAvailability();
            });

            vitPhone.addEventListener('blur', () => {
                if (!vitPhone.value.trim()) {
                    setFieldError('phone', '');
                    return;
                }
                const check = validateBrMobile(vitPhone.value);
                setFieldError('phone', check.valid ? '' : check.error);
                if (check.valid) vitPhone.value = check.formatted;
            });
        }

        if (vitName) {
            vitName.addEventListener('input', () => {
                setFieldError('name', '');
                showVitError('');
                updateSubmitAvailability();
            });
            vitName.addEventListener('blur', () => {
                if (!vitName.value.trim()) {
                    setFieldError('name', '');
                    return;
                }
                const check = validateFullName(vitName.value);
                setFieldError('name', check.valid ? '' : check.error);
            });
        }

        if (vitEmail) {
            vitEmail.addEventListener('input', () => {
                setFieldError('email', '');
                showVitError('');
                updateSubmitAvailability();
            });
            vitEmail.addEventListener('blur', () => {
                if (!vitEmail.value.trim()) {
                    setFieldError('email', '');
                    return;
                }
                const check = validateEmailValue(vitEmail.value);
                setFieldError('email', check.valid ? '' : check.error);
            });
        }

        if (vitCheck) {
            vitCheck.addEventListener('change', () => {
                showVitError('');
                updateSubmitAvailability();
            });
        }

        function showVitError(msg) {
            if (!vitError) return;
            vitError.textContent = msg;
            vitError.classList.toggle('show', !!msg);
        }

        function setSubmittedState(isSubmitted) {
            if (isSubmitted) {
                vitForm.style.display = 'none';
                if (vitSuccess) vitSuccess.style.display = 'block';
            } else {
                vitForm.reset();
                clearAllFieldErrors();
                if (vitSuccess) vitSuccess.style.display = 'none';
                vitForm.style.display = 'flex';
                updateSubmitAvailability();
            }
        }

        vitFormControllers.push({ setSubmittedState });
        updateSubmitAvailability();

        vitForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            clearAllFieldErrors();

            const nameCheck = validateFullName(vitName?.value);
            const phoneCheck = validateBrMobile(vitPhone?.value);
            const emailCheck = validateEmailValue(vitEmail?.value);
            const isConfirmed = !!vitCheck?.checked;

            let firstInvalidEl = null;

            if (!nameCheck.valid) {
                setFieldError('name', nameCheck.error);
                if (!firstInvalidEl) firstInvalidEl = vitName;
            }
            if (!phoneCheck.valid) {
                setFieldError('phone', phoneCheck.error);
                if (!firstInvalidEl) firstInvalidEl = vitPhone;
            }
            if (!emailCheck.valid) {
                setFieldError('email', emailCheck.error);
                if (!firstInvalidEl) firstInvalidEl = vitEmail;
            }
            if (!isConfirmed) {
                showVitError('Marque a caixa de confirmação de dados para continuar.');
                if (!firstInvalidEl) firstInvalidEl = vitCheck;
            }

            if (firstInvalidEl) {
                firstInvalidEl.focus();
                return;
            }

            if (vitPhone) vitPhone.value = phoneCheck.formatted;

            const prevHtml = vitSubmitBtn ? vitSubmitBtn.innerHTML : '';
            isSubmitting = true;
            if (vitSubmitBtn) {
                vitSubmitBtn.disabled = true;
                vitSubmitBtn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> <span>Enviando...</span>';
            }

            try {
                const res = await fetch(`${API_BASE}/api/notify`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        name: nameCheck.value,
                        phone: phoneCheck.formatted,
                        email: emailCheck.value,
                        stage: 'Vitalidade',
                        confirmed: true
                    })
                });
                if (!res.ok) throw new Error(`HTTP ${res.status}`);
                let savedLeadId = '';
                try { savedLeadId = (await res.json()).id || ''; } catch (err) { }

                try {
                    localStorage.setItem(VIT_SUBMITTED_KEY, '1');
                    if (savedLeadId) localStorage.setItem(VIT_LEAD_ID_KEY, savedLeadId);
                } catch (err) { }
                setAllVitalidadeFormsState(true);
                showCustomToast('Cadastro confirmado para a Etapa Vitalidade! ❤️', false);
                fireRedVipConfetti(true);
            } catch (err) {
                console.error('Erro ao enviar formulário Vitalidade:', err);
                showVitError('Não foi possível enviar agora. Tente novamente em instantes.');
            } finally {
                isSubmitting = false;
                if (vitSubmitBtn) {
                    vitSubmitBtn.innerHTML = prevHtml;
                }
                updateSubmitAvailability();
            }
        });

        if (vitResetBtn && vitSuccess) {
            vitResetBtn.addEventListener('click', () => {
                setAllVitalidadeFormsState(false);
            });
        }
    });

    // Restaura estado "Obrigado por fazer parte!" em todos os formulários se já respondeu antes
    let hasSubmittedVitalidade = false;
    let hasDismissedVipPopup = false;
    try {
        hasSubmittedVitalidade = localStorage.getItem(VIT_SUBMITTED_KEY) === '1';
        hasDismissedVipPopup = localStorage.getItem(VIT_VIP_DISMISSED_KEY) === '1';
    } catch (err) { }

    if (hasSubmittedVitalidade) {
        setAllVitalidadeFormsState(true);
    }

    // Controlador do Popup VIP de Entrada (Vitalidade 2027)
    const vipOverlay = document.getElementById('vitalidadeVipOverlay');
    const vipNeverShowBtn = document.getElementById('vipNeverShowBtn');
    let vipLockedScrollY = 0;

    function lockPageScrollForVip() {
        if (document.body.classList.contains('vip-modal-open')) return;
        vipLockedScrollY = window.scrollY || window.pageYOffset || document.documentElement.scrollTop || 0;
        const scrollbarW = window.innerWidth - document.documentElement.clientWidth;
        document.body.style.top = `-${vipLockedScrollY}px`;
        if (scrollbarW > 0) {
            document.body.style.paddingRight = `${scrollbarW}px`;
        }
        document.documentElement.classList.add('vip-modal-open');
        document.body.classList.add('vip-modal-open');
    }

    function unlockPageScrollForVip() {
        if (!document.body.classList.contains('vip-modal-open')) return;
        document.documentElement.classList.remove('vip-modal-open');
        document.body.classList.remove('vip-modal-open');
        document.body.style.top = '';
        document.body.style.paddingRight = '';
        const prevBehavior = document.documentElement.style.scrollBehavior;
        document.documentElement.style.scrollBehavior = 'auto';
        window.scrollTo(0, vipLockedScrollY);
        document.documentElement.style.scrollBehavior = prevBehavior;
    }

    function openVipModal() {
        if (!vipOverlay) return;
        vipOverlay.classList.add('is-open');
        vipOverlay.setAttribute('aria-hidden', 'false');
        lockPageScrollForVip();
        refreshWppFloat();
        setTimeout(() => fireRedVipConfetti(false), 180);
    }

    function closeVipModal() {
        if (!vipOverlay) return;
        vipOverlay.classList.remove('is-open');
        vipOverlay.setAttribute('aria-hidden', 'true');
        unlockPageScrollForVip();
        refreshWppFloat();
    }

    if (vipOverlay) {
        // Fecha apenas pelos botões explícitos (X, Fechar ou "Não mostrar novamente") — clicar fora não fecha
        vipOverlay.querySelectorAll('[data-vip-close]').forEach(btn => {
            btn.addEventListener('click', closeVipModal);
        });

        if (vipNeverShowBtn) {
            vipNeverShowBtn.addEventListener('click', () => {
                try { localStorage.setItem(VIT_VIP_DISMISSED_KEY, '1'); } catch (err) { }
                closeVipModal();
            });
        }

        if (!hasSubmittedVitalidade && !hasDismissedVipPopup) {
            setTimeout(openVipModal, 650);
        }
    }
});

/* =====================================================
   OUTRAS FUNCIONALIDADES (NOTIFICAÇÃO, REGULAMENTO)
====================================================== */
document.addEventListener('DOMContentLoaded', () => {
    const modal = document.getElementById('notifyModal');
    const openButtons = document.querySelectorAll('.notify-flag');
    const closeButton = document.querySelector('.close-modal');
    const form = document.getElementById('notifyForm');
    const toast = document.getElementById('successToast');

    if (openButtons.length > 0) {
        openButtons.forEach(btn => {
            btn.addEventListener('click', () => {
                form.reset();
                const card = btn.closest('.stage-card');
                const stageName = card?.querySelector('h3')?.innerText || "Geral";
                const checkbox = Array.from(document.querySelectorAll('input[name="etapas_selecionadas"]')).find(cb => cb.value.toLowerCase().trim() === stageName.toLowerCase().trim());
                if (checkbox) checkbox.checked = true;
                modal.showModal(); document.body.classList.add('modal-open');
            });
        });
        if (closeButton) closeButton.addEventListener('click', () => { modal.close(); document.body.classList.remove('modal-open'); });
        modal.addEventListener('click', (e) => { if (e.target === modal) { modal.close(); document.body.classList.remove('modal-open'); } });

        form.addEventListener('submit', async (e) => {
            e.preventDefault();
            const name = document.getElementById('userName').value;
            const phone = document.getElementById('userPhone').value.replace(/\D/g, "");
            const email = document.getElementById('userEmail').value;
            const checks = Array.from(document.querySelectorAll('input[name="etapas_selecionadas"]:checked'));

            if (checks.length === 0) return;

            try {
                await Promise.all(checks.map(cb => fetch(`${API_BASE}/api/notify`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name, phone, email, stage: cb.value }) })));
                modal.close(); document.body.classList.remove('modal-open');
                if (toast) { toast.textContent = "Obrigado! Em breve entraremos em contato."; toast.style.backgroundColor = '#10b981'; toast.classList.add('show'); setTimeout(() => toast.classList.remove('show'), 4000); }
                form.reset();
            } catch (err) { console.error(err); }
        });
    }

    const linkAbrir = document.getElementById('abrirModal');
    const modalReg = document.getElementById('modalRegulamento');
    const btnFechar = document.getElementById('fecharModal');
    const conteudoModal = document.getElementById('conteudoRegulamento');

    if (linkAbrir && modalReg) {
        linkAbrir.addEventListener('click', function (event) {
            event.preventDefault();
            modalReg.classList.add('active'); document.body.classList.add('no-scroll');
            fetch('/paginas/regulamento.html').then(r => r.text()).then(html => { conteudoModal.innerHTML = html; }).catch(e => { conteudoModal.innerHTML = '<p style="color:red;">Falha ao carregar.</p>'; });
        });
        const fecharOModal = () => { modalReg.classList.remove('active'); document.body.classList.remove('no-scroll'); };
        if (btnFechar) btnFechar.addEventListener('click', fecharOModal);
        modalReg.addEventListener('click', function (event) { if (event.target === modalReg) fecharOModal(); });
    }

    // 5. MODAL DE INDICAÇÃO DE HOSPEDAGEM (HOTEL) & CONTADOR DE CLIQUES
    const btnOpenHotel = document.getElementById('btnOpenHotelModal');
    const hotelModal = document.getElementById('hotelModal');
    const closeHotel = document.getElementById('closeHotelModal');
    const btnHotelRedirect = document.getElementById('btnHotelRedirect');

    if (btnOpenHotel && hotelModal) {
        const registrarCliqueHotel = () => {
            fetch(`${API_BASE}/api/hotel-click`, { method: 'POST', keepalive: true }).catch(() => {});
        };

        const abrirHotelModal = (e) => {
            if (e) e.preventDefault();

            hotelModal.classList.add('active');
            hotelModal.style.display = 'flex';
            document.body.classList.add('no-scroll');
        };

        const fecharHotelModal = () => {
            hotelModal.classList.remove('active');
            hotelModal.style.display = 'none';
            document.body.classList.remove('no-scroll');
        };

        btnOpenHotel.addEventListener('click', abrirHotelModal);

        if (closeHotel) {
            closeHotel.addEventListener('click', fecharHotelModal);
        }

        hotelModal.addEventListener('click', (e) => {
            if (e.target === hotelModal) {
                fecharHotelModal();
            }
        });

        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape' && hotelModal.classList.contains('active')) {
                fecharHotelModal();
            }
        });

        if (btnHotelRedirect) {
            btnHotelRedirect.addEventListener('click', () => {
                registrarCliqueHotel();
            });
        }
    }
        /* remove-old-redirect
            btnHotelRedirect.addEventListener('click', () => {
    
            });
        }
    }

*/
    if (!window.location.search.includes('ref=')) {
        fetch(`${API_BASE}/registrar-acesso-direto`, { method: 'POST' }).catch(() => { });
    }
});

/* =====================================================
   CARROSSEL SUPERIOR E OBSERVERS
====================================================== */
window.registrarCliqueBanner = function (index) {
    fetch(`${API_BASE}/api/click-cta-banner`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ index: index }) }).catch(e => e);
};

async function carregarCarrossel() {
    try {
        const resposta = await fetch(`${API_BASE}/api/carousel`);
        const dados = await resposta.json();
        const container = document.getElementById('carouselTrack');
        const indicadores = document.getElementById('carouselIndicators');

        if (!dados.slides || dados.slides.length === 0) {
            const mainCar = document.getElementById('mainCarousel');
            if (mainCar) mainCar.style.display = 'none';
            return;
        }

        container.innerHTML = dados.slides.map((slide, i) => `
            <div class="carousel-slide">
                <a href="${slide.link || '#'}" target="_blank" onclick="registrarCliqueBanner(${i})">
                    <picture><source media="(max-width: 768px)" srcset="${slide.imgMobile || slide.img}"><img src="${slide.img}" alt="Banner Alvorada Race" style="width: 100%; object-fit: cover;"></picture>
                </a>
            </div>
        `).join('');

        indicadores.innerHTML = dados.slides.map((_, i) => `<button class="carousel-dot ${i === 0 ? 'active' : ''}" data-index="${i}"></button>`).join('');

        let indiceAtual = 0; let temporizador;
        function mudarParaSlide(novoIndice) {
            indiceAtual = novoIndice;
            container.style.transform = `translateX(-${indiceAtual * 100}vw)`;
            document.querySelectorAll('.carousel-dot').forEach((dot, idx) => { dot.classList.toggle('active', idx === indiceAtual); });
        }
        function iniciarAutoPlay() {
            clearTimeout(temporizador);
            const ms = (dados.slides[indiceAtual].duracao || 5) * 1000;
            temporizador = setTimeout(() => { mudarParaSlide((indiceAtual + 1) % dados.slides.length); iniciarAutoPlay(); }, ms);
        }
        indicadores.addEventListener('click', (e) => {
            if (e.target.classList.contains('carousel-dot')) { mudarParaSlide(parseInt(e.target.getAttribute('data-index'))); iniciarAutoPlay(); }
        });
        if (dados.slides.length > 1) iniciarAutoPlay();
    } catch (e) { console.error(e); }
}
document.addEventListener('DOMContentLoaded', carregarCarrossel);

document.addEventListener("DOMContentLoaded", () => {
    const scrollObserver = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) { entry.target.classList.add("active"); scrollObserver.unobserve(entry.target); }
        });
    }, { threshold: 0.15 });

    document.querySelectorAll(".anim-fade, .anim-slide-up").forEach(el => { scrollObserver.observe(el); });

    const accordionSection = document.getElementById("stagesAccordion");
    if (accordionSection) {
        const stagesObserver = new IntersectionObserver((entries) => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    entry.target.querySelectorAll(".stage-card").forEach((card, index) => { setTimeout(() => { card.classList.add("active"); }, index * 200); });
                    stagesObserver.unobserve(entry.target);
                }
            });
        }, { threshold: 0.2 });
        stagesObserver.observe(accordionSection);
    }
});

/* =====================================================
   MODAL DE RESULTADOS OFICIAIS
====================================================== */
document.addEventListener('DOMContentLoaded', () => {
    const resultsModal = document.getElementById('resultsModal');
    const openResultsBtn = document.getElementById('openResultsModalBtn');
    const openEquilibrioResultsBtn = document.getElementById('openEquilibrioResultsBtn');
    const closeResultsBtn = document.querySelector('.close-results-modal');
    const stepGender = document.getElementById('stepGender');
    const stepDistance = document.getElementById('stepDistance');
    const backToGenderBtn = document.getElementById('backToGenderBtn');

    let selectedGender = '';

    const openEquilibrioModal = () => {
        if (!resultsModal) return;
        selectedGender = '';
        stepGender.classList.remove('hidden'); stepGender.classList.add('flex');
        stepDistance.classList.add('hidden'); stepDistance.classList.remove('flex');
        resultsModal.showModal(); document.body.classList.add('modal-open');
    };

    if (openResultsBtn) {
        openResultsBtn.addEventListener('click', (e) => {
            if (openResultsBtn.dataset.disabled === 'true') {
                e.preventDefault();
                return;
            }
            if (openResultsBtn.dataset.externalUrl) {
                return; // Deixa o link <a> abrir normalmente em nova aba
            }
            openEquilibrioModal();
        });
    }

    if (openEquilibrioResultsBtn) {
        openEquilibrioResultsBtn.addEventListener('click', openEquilibrioModal);
    }

    if (resultsModal) {
        closeResultsBtn.addEventListener('click', () => { resultsModal.close(); document.body.classList.remove('modal-open'); });
        resultsModal.addEventListener('click', (e) => { if (e.target === resultsModal) { resultsModal.close(); document.body.classList.remove('modal-open'); } });

        document.querySelectorAll('.gender-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                selectedGender = btn.getAttribute('data-gender');
                stepGender.classList.add('hidden'); stepGender.classList.remove('flex');
                stepDistance.classList.remove('hidden'); stepDistance.classList.add('flex');
            });
        });

        backToGenderBtn.addEventListener('click', () => {
            selectedGender = '';
            stepDistance.classList.add('hidden'); stepDistance.classList.remove('flex');
            stepGender.classList.remove('hidden'); stepGender.classList.add('flex');
        });

        document.querySelectorAll('.distance-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                const distance = btn.getAttribute('data-distance');
                if (selectedGender && distance) {
                    window.open(`assets/FX${distance}${selectedGender}.pdf`, '_blank');
                    resultsModal.close(); document.body.classList.remove('modal-open');
                }
            });
        });
    }
});


/* =====================================================
   DINÂMICA DA JORNADA ENTRE ETAPAS (SAQUAREMA -> CABO FRIO)
====================================================== */
document.addEventListener('DOMContentLoaded', () => {
    const svg = document.getElementById('raceJourneySvg');
    if (!svg) return;

    // Datas oficiais: Etapa Equilíbrio (Saquarema: 13/09/2026) -> Etapa Leveza (Cabo Frio: 06/12/2026)
    const PREV_STAGE_DATE = new Date('2026-09-13T07:00:00-03:00').getTime();
    const NEXT_STAGE_DATE = new Date(PAGE_CONFIG.eventDate || '2026-12-06T07:00:00-03:00').getTime();

    const wrapper = document.getElementById('raceJourneyBanner');
    const daysNumberEl = document.getElementById('rjDaysNumber');
    const runnerGroup = document.getElementById('rjRunnerGroup');
    const runnerStatusText = document.getElementById('rjRunnerStatusText');
    const trackProgress = document.getElementById('rjTrackProgress');
    const leftGroup = document.getElementById('rjLeftGroup');
    const rightBgGroup = document.getElementById('rjRightBgGroup');
    const rightGroup = document.getElementById('rjRightGroup');
    const trackGroup = document.getElementById('rjTrackGroup');
    const trackBorder = document.getElementById('rjTrackBorder');
    const trackSurface = document.getElementById('rjTrackSurface');
    const trackTopCurb = document.getElementById('rjTrackTopCurb');
    const trackBotCurb = document.getElementById('rjTrackBotCurb');
    const trackCenterLine = document.getElementById('rjTrackCenterLine');
    const trackMilestones = document.getElementById('rjTrackMilestones');
    const skyBg = document.getElementById('rjSkyBg');
    const skyOverlay = document.getElementById('rjSkyOverlay');
    const seaBg = document.getElementById('rjSeaBg');
    const coastBase = document.getElementById('rjCoastBase');
    const sandTransition = document.getElementById('rjSandTransition');
    const timerCard = document.getElementById('rjTimerCard');

    function updateJourneyScene(animateEntry = false) {
        const now = Date.now();
        const totalDuration = Math.max(NEXT_STAGE_DATE - PREV_STAGE_DATE, 1);
        const elapsed = Math.max(now - PREV_STAGE_DATE, 0);
        const remainingMs = Math.max(NEXT_STAGE_DATE - now, 0);

        // Cálculo de dias restantes até 06/12 (Etapa Leveza - Cabo Frio)
        const daysLeft = Math.ceil(remainingMs / (1000 * 60 * 60 * 24));
        if (daysNumberEl) {
            daysNumberEl.textContent = remainingMs <= 0 ? 'HOJE!' : `${daysLeft} DIAS`;
        }

        // Progresso real baseado na data (limitado entre 8% e 92% para o bonequinho ficar bem visível na pista)
        const rawProgress = Math.min(Math.max(elapsed / totalDuration, 0), 1);
        const visualProgress = 0.08 + rawProgress * 0.84;
        const pct = Math.round(rawProgress * 100);

        // Mede a largura e altura reais do container para ocupar 100% da largura e 100% da altura
        const rect = wrapper ? wrapper.getBoundingClientRect() : { width: window.innerWidth, height: 200 };
        const containerW = Math.max(rect.width || window.innerWidth, 320);
        const containerH = Math.max(rect.height || 200, 120);
        const isMobile = window.innerWidth < 768;

        // No desktop, viewWidth acompanha a proporção exata da tela (100% largura sem sobras laterais).
        // No mobile, aplicamos escala proporcional nas extremidades para caber tudo em 100% da tela.
        const sideScale = isMobile ? 0.66 : 1;
        const viewWidth = isMobile
            ? 680
            : Math.max(Math.round((containerW / containerH) * 200), 960);

        const leftWidth = Math.round(356 * sideScale);
        const rightWidth = Math.round(352 * sideScale);
        const rightGroupX = viewWidth - rightWidth;
        const yOffset = Math.round(200 * (1 - sideScale));

        svg.setAttribute('viewBox', `0 0 ${viewWidth} 200`);
        if (skyBg) skyBg.setAttribute('width', viewWidth);
        if (skyOverlay) skyOverlay.setAttribute('width', viewWidth);
        if (seaBg) seaBg.setAttribute('width', viewWidth);
        if (coastBase) coastBase.setAttribute('width', viewWidth);
        if (sandTransition) {
            const sandStart = Math.round(viewWidth * 0.45);
            sandTransition.setAttribute('d', `M ${sandStart} 136 L ${viewWidth} 136 L ${viewWidth} 200 L ${sandStart - 60} 200 Z`);
        }

        if (leftGroup) {
            leftGroup.setAttribute('transform', `translate(0, ${yOffset}) scale(${sideScale})`);
        }
        if (rightBgGroup) {
            rightBgGroup.setAttribute('transform', `translate(${rightGroupX}, ${yOffset}) scale(${sideScale})`);
        }
        if (rightGroup) {
            rightGroup.setAttribute('transform', `translate(${rightGroupX}, ${yOffset}) scale(${sideScale})`);
        }
        if (trackGroup) {
            trackGroup.setAttribute('transform', `translate(0, ${yOffset}) scale(1, ${sideScale})`);
        }

        // Limites da pista de caminhada entre a faixa de CHEGADA (Esquerda) e a faixa de INÍCIO (Direita)
        const trackStartX = leftWidth;
        const trackEndX = rightGroupX + Math.round(16 * sideScale);
        const trackWidth = Math.max(trackEndX - trackStartX, 90);

        if (trackBorder) {
            trackBorder.setAttribute('x', trackStartX - 24);
            trackBorder.setAttribute('width', trackWidth + 44);
        }
        if (trackSurface) {
            trackSurface.setAttribute('x', trackStartX - 24);
            trackSurface.setAttribute('width', trackWidth + 44);
        }
        if (trackTopCurb) {
            trackTopCurb.setAttribute('x1', trackStartX - 24);
            trackTopCurb.setAttribute('x2', trackEndX + 20);
        }
        if (trackBotCurb) {
            trackBotCurb.setAttribute('x1', trackStartX - 24);
            trackBotCurb.setAttribute('x2', trackEndX + 20);
        }
        if (trackCenterLine) {
            trackCenterLine.setAttribute('x1', trackStartX);
            trackCenterLine.setAttribute('x2', trackEndX);
        }

        // Marcadores de quilometragem/progresso na borda da pista
        if (trackMilestones) {
            const stops = isMobile ? [0.5] : [0.25, 0.5, 0.75];
            trackMilestones.innerHTML = stops.map(stop => {
                const mx = Math.round(trackStartX + stop * trackWidth);
                const passed = rawProgress >= stop;
                const color = passed ? '#4469DD' : '#64748b';
                return `
                    <g transform="translate(${mx}, 134)">
                        <rect x="-15" y="-13" width="30" height="13" rx="4" fill="${color}" stroke="#ffffff" stroke-width="1" />
                        <text x="0" y="-4" text-anchor="middle" fill="#ffffff" font-family="Gotham-Black, Arial, sans-serif" font-weight="900" font-size="7.5">${Math.round(stop * 100)}%</text>
                    </g>
                `;
            }).join('');
        }

        // Posição X e Y atual do bonequinho na pista
        const runnerScale = isMobile ? 1.05 : 1.38;
        const runnerY = isMobile ? 116 : 90;
        const runnerX = Math.round(trackStartX + visualProgress * (trackWidth - 18));
        const progressBarWidth = Math.max(runnerX - trackStartX + 8, 12);

        if (runnerStatusText) {
            runnerStatusText.textContent = `LEVEZA • ${pct}%`;
        }

        if (animateEntry && runnerGroup && trackProgress) {
            const startX = trackStartX + 10;
            const duration = 1500;
            const startTime = performance.now();
            trackProgress.setAttribute('x', trackStartX);

            function stepWalk(nowTime) {
                const t = Math.min((nowTime - startTime) / duration, 1);
                const ease = 1 - Math.pow(1 - t, 3);
                const curX = Math.round(startX + (runnerX - startX) * ease);
                const curW = Math.max(curX - trackStartX + 8, 12);
                runnerGroup.setAttribute('transform', `translate(${curX}, ${runnerY}) scale(${runnerScale})`);
                trackProgress.setAttribute('width', curW);
                if (t < 1) requestAnimationFrame(stepWalk);
            }
            requestAnimationFrame(stepWalk);
        } else {
            if (runnerGroup) runnerGroup.setAttribute('transform', `translate(${runnerX}, ${runnerY}) scale(${runnerScale})`);
            if (trackProgress) {
                trackProgress.setAttribute('x', trackStartX);
                trackProgress.setAttribute('width', progressBarWidth);
            }
        }
    }

    // Inicializa e atualiza a cada minuto e ao redimensionar a tela
    updateJourneyScene(true);
    setInterval(() => updateJourneyScene(false), 60000);

    // =========================================================
    // CENÁRIO DE PRAIA PÓS-ETAPA (PÓDIO NO MEIO + BONEQUINHOS DE AZUL)
    // =========================================================
    const beachSvg = document.getElementById('raceBeachCelebrationSvg');
    const rbcSkyBg = document.getElementById('rbcSkyBg');
    const rbcSkyOverlay = document.getElementById('rbcSkyOverlay');
    const rbcSeaBg = document.getElementById('rbcSeaBg');
    const rbcShoreWave1 = document.getElementById('rbcShoreWave1');
    const rbcShoreWave2 = document.getElementById('rbcShoreWave2');
    const rbcSandBase = document.getElementById('rbcSandBase');
    const rbcSandDune = document.getElementById('rbcSandDune');
    const rbcLeftIsland = document.getElementById('rbcLeftIsland');
    const rbcRightIsland = document.getElementById('rbcRightIsland');
    const rbcLeftBeachGroup = document.getElementById('rbcLeftBeachGroup');
    const rbcRightBeachGroup = document.getElementById('rbcRightBeachGroup');
    const rbcCenterPodiumGroup = document.getElementById('rbcCenterPodiumGroup');

    function updateBeachCelebrationScene() {
        if (!beachSvg || beachSvg.classList.contains('hidden')) return;

        const rect = wrapper ? wrapper.getBoundingClientRect() : { width: window.innerWidth, height: 200 };
        const containerW = Math.max(rect.width || window.innerWidth, 320);
        const containerH = Math.max(rect.height || 200, 120);
        const isMobile = window.innerWidth < 768;

        const viewWidth = isMobile
            ? 680
            : Math.max(Math.round((containerW / containerH) * 200), 960);

        beachSvg.setAttribute('viewBox', `0 0 ${viewWidth} 200`);
        if (rbcSkyBg) rbcSkyBg.setAttribute('width', viewWidth);
        if (rbcSkyOverlay) rbcSkyOverlay.setAttribute('width', viewWidth);
        if (rbcSeaBg) rbcSeaBg.setAttribute('width', viewWidth);

        if (rbcShoreWave1) {
            rbcShoreWave1.setAttribute('d', `M -20 128 Q ${Math.round(viewWidth * 0.15)} 118 ${Math.round(viewWidth * 0.32)} 128 T ${Math.round(viewWidth * 0.66)} 126 T ${viewWidth + 20} 128`);
        }
        if (rbcShoreWave2) {
            rbcShoreWave2.setAttribute('d', `M -10 135 Q ${Math.round(viewWidth * 0.16)} 126 ${Math.round(viewWidth * 0.34)} 135 T ${Math.round(viewWidth * 0.68)} 133 T ${viewWidth + 20} 135`);
        }
        if (rbcSandBase) {
            rbcSandBase.setAttribute('d', `M -20 134 Q ${Math.round(viewWidth * 0.2)} 122 ${Math.round(viewWidth * 0.45)} 132 T ${Math.round(viewWidth * 0.8)} 128 T ${viewWidth + 20} 132 L ${viewWidth + 20} 200 L -20 200 Z`);
        }
        if (rbcSandDune) {
            rbcSandDune.setAttribute('d', `M -20 156 Q ${Math.round(viewWidth * 0.25)} 142 ${Math.round(viewWidth * 0.55)} 152 T ${viewWidth + 20} 146 L ${viewWidth + 20} 200 L -20 200 Z`);
        }
        if (rbcRightIsland) {
            const ix = Math.max(viewWidth - 220, 480);
            rbcRightIsland.setAttribute('d', `M ${ix} 106 Q ${ix + 55} 80 ${ix + 125} 106 Z`);
        }
        if (rbcLeftIsland) {
            rbcLeftIsland.setAttribute('d', `M 30 106 Q 85 82 150 106 Z`);
        }

        const sideScale = isMobile ? 0.64 : 1;
        const yOffsetSide = Math.round(200 * (1 - sideScale));
        if (rbcLeftBeachGroup) {
            rbcLeftBeachGroup.setAttribute('transform', `translate(0, ${yOffsetSide}) scale(${sideScale})`);
        }
        if (rbcRightBeachGroup) {
            const rightW = Math.round(300 * sideScale);
            rbcRightBeachGroup.setAttribute('transform', `translate(${viewWidth - rightW}, ${yOffsetSide}) scale(${sideScale})`);
        }

        // Centraliza o grande pódio com os bonequinhos de azul exatamente no meio da praia
        if (rbcCenterPodiumGroup) {
            const centerScale = isMobile ? 0.84 : 1;
            const podiumGroupWidth = 480 * centerScale;
            const centerX = Math.round((viewWidth - podiumGroupWidth) / 2);
            const centerY = Math.round(200 * (1 - centerScale));
            rbcCenterPodiumGroup.setAttribute('transform', `translate(${centerX}, ${centerY}) scale(${centerScale})`);
        }
    }

    window.updateBeachCelebrationScene = updateBeachCelebrationScene;

    window.addEventListener('resize', () => {
        updateJourneyScene(false);
        updateBeachCelebrationScene();
    });

    // Função global que ativa/desativa as 3 transformações SOMENTE QUANDO FINALIZAR A ETAPA
    window.applyStageFinalizedState = function (isFinalized) {
        const journeySvgEl = document.getElementById('raceJourneySvg');
        const beachSvgEl = document.getElementById('raceBeachCelebrationSvg');
        const resultsSection = document.getElementById('resultsSection');
        const resultsTrophyIcon = document.getElementById('resultsTrophyIcon');
        const resultsStageName = document.getElementById('resultsStageName');
        const resultsDescription = document.getElementById('resultsDescription');
        const openResultsModalBtn = document.getElementById('openResultsModalBtn');
        const footerApoio = document.getElementById('footerApoioSection');
        const footerParceria = document.getElementById('footerParceriaSection');
        const footerHospedagem = document.getElementById('footerHospedagemSection');

        if (isFinalized) {
            // 1. Muda a animação de faltam X dias para o cenário de praia com pódio no meio e bonequinhos de azul comemorando
            if (journeySvgEl) journeySvgEl.classList.add('hidden');
            if (beachSvgEl) {
                beachSvgEl.classList.remove('hidden');
                updateBeachCelebrationScene();
            }

            // 2. Resultados Oficiais da Etapa Leveza (azul #4469dd com link oficial)
            if (resultsSection) {
                resultsSection.classList.remove('border-emerald-200/70', 'from-emerald-50', 'to-green-100');
                resultsSection.style.borderColor = 'rgba(68, 105, 221, 0.35)';
                resultsSection.style.background = 'linear-gradient(135deg, #eff6ff 0%, #dbeafe 100%)';
            }
            if (resultsTrophyIcon) {
                resultsTrophyIcon.classList.remove('text-emerald-500');
                resultsTrophyIcon.style.color = '#4469dd';
            }
            if (resultsStageName) {
                resultsStageName.classList.remove('text-emerald-600');
                resultsStageName.style.color = '#4469dd';
                resultsStageName.textContent = 'Etapa Leveza';
            }
            if (resultsDescription) {
                resultsDescription.textContent = 'A Etapa Leveza foi um sucesso! Confira a classificação geral e encontre o seu tempo oficial.';
            }
            if (openResultsModalBtn) {
                openResultsModalBtn.classList.remove('bg-emerald-600', 'hover:bg-emerald-700');
                openResultsModalBtn.classList.add('hover:scale-105');
                openResultsModalBtn.style.backgroundColor = '#4469dd';
                openResultsModalBtn.style.cursor = 'pointer';
                delete openResultsModalBtn.dataset.disabled;
                openResultsModalBtn.dataset.externalUrl = 'https://esportecorrida.com.br/v3/resultado_.php?evt=2760';
                if (openResultsModalBtn.tagName === 'A') {
                    openResultsModalBtn.href = 'https://esportecorrida.com.br/v3/resultado_.php?evt=2760';
                }
                openResultsModalBtn.innerHTML = '<i class="fa-solid fa-medal text-xl"></i> Ver Resultados';
            }

            // 3. Oculta todas as marcas do rodapé, ficando apenas "Apresentam:"
            // Oculta por classe genérica (.marca-ocultar-ao-finalizar), por contêiner geral (#footerMarcasSection) e por IDs específicos:
            document.querySelectorAll('.marca-ocultar-ao-finalizar').forEach(el => { el.style.display = 'none'; });

            const marcasSection = document.getElementById('footerMarcasSection');
            const apresentamWrapper = document.getElementById('footerApresentamWrapper');
            if (marcasSection) {
                Array.from(marcasSection.children).forEach(child => {
                    if (child !== apresentamWrapper && child.id !== 'footerApresentamWrapper') {
                        child.style.display = 'none';
                    }
                });
            }

            if (footerApoio) footerApoio.style.display = 'none';
            if (footerParceria) footerParceria.style.display = 'none';
            if (footerHospedagem) footerHospedagem.style.display = 'none';
        } else {
            // Estado padrão
            if (beachSvgEl) beachSvgEl.classList.add('hidden');
            if (journeySvgEl) {
                journeySvgEl.classList.remove('hidden');
                updateJourneyScene(false);
            }

            if (resultsSection) {
                resultsSection.style.borderColor = 'rgba(68, 105, 221, 0.35)';
                resultsSection.style.background = 'linear-gradient(135deg, #eff6ff 0%, #dbeafe 100%)';
            }
            if (resultsTrophyIcon) {
                resultsTrophyIcon.style.color = '#4469dd';
            }
            if (resultsStageName) {
                resultsStageName.style.color = '#4469dd';
                resultsStageName.textContent = 'Etapa Leveza';
            }
            if (resultsDescription) {
                resultsDescription.textContent = 'A Etapa Leveza foi um sucesso! Confira a classificação geral e encontre o seu tempo oficial.';
            }
            if (openResultsModalBtn) {
                openResultsModalBtn.style.backgroundColor = '#4469dd';
                openResultsModalBtn.style.cursor = 'pointer';
                delete openResultsModalBtn.dataset.disabled;
                openResultsModalBtn.dataset.externalUrl = 'https://esportecorrida.com.br/v3/resultado_.php?evt=2760';
                if (openResultsModalBtn.tagName === 'A') {
                    openResultsModalBtn.href = 'https://esportecorrida.com.br/v3/resultado_.php?evt=2760';
                }
                openResultsModalBtn.innerHTML = '<i class="fa-solid fa-medal text-xl"></i> Ver Resultados';
            }

            document.querySelectorAll('.marca-ocultar-ao-finalizar').forEach(el => { el.style.display = ''; });

            const marcasSection = document.getElementById('footerMarcasSection');
            if (marcasSection) {
                Array.from(marcasSection.children).forEach(child => {
                    child.style.display = '';
                });
            }

            if (footerApoio) footerApoio.style.display = '';
            if (footerParceria) footerParceria.style.display = '';
            if (footerHospedagem) footerHospedagem.style.display = '';
        }
    };

    if (window.location.search.includes('previewFinalizada=1')) {
        window.applyStageFinalizedState(true);
    }

    // Interação divertida ao clicar no bonequinho ou no card de Cabo Frio
    if (runnerGroup) {
        runnerGroup.addEventListener('click', () => {
            if (runnerStatusText) {
                const original = runnerStatusText.textContent;
                runnerStatusText.textContent = 'BORA CABO FRIO! 🔥';
                setTimeout(() => { runnerStatusText.textContent = original; }, 2200);
            }
        });
    }

    if (timerCard) {
        timerCard.addEventListener('click', () => {
            const etapasSection = document.getElementById('etapas');
            if (etapasSection) {
                etapasSection.scrollIntoView({ behavior: 'smooth' });
                const activeStageCard = document.querySelector('.stage-card[data-stage-card]');
                if (activeStageCard && !activeStageCard.classList.contains('is-active')) {
                    activeStageCard.click();
                }
            }
        });
    }
});

/* =====================================================
   LOGOS DINÂMICAS DO RODAPÉ (APOIO & PARCERIA VIA ADMIN)
====================================================== */
document.addEventListener('DOMContentLoaded', () => {
    const FALLBACK_FOOTER_LOGOS = {
        apoio: [
            { id: 'logo_nestle', name: 'Nestlé', src: 'assets/Marcas/nestle.png' },
            { id: 'logo_michelob', name: 'Michelob Ultra', src: 'assets/Marcas/Michelob.png' },
            { id: 'logo_redbull', name: 'Red Bull', src: 'assets/Marcas/RedBull.png' },
            { id: 'logo_piraque', name: 'Piraquê', src: 'assets/Marcas/Piraquê.png' },
            { id: 'logo_3coracoes', name: '3 Corações', src: 'assets/logo-3c.png' },
            { id: 'logo_uau', name: 'UAU', src: 'assets/Marcas/uau logo.png' },
            { id: 'logo_neve', name: 'Neve', src: 'assets/Marcas/neve marca logo.png' },
            { id: 'logo_powerade', name: 'PowerAde', src: 'assets/Marcas/powerade marca logo.png' },
            { id: 'logo_nissin', name: 'Nissin Lamen', src: 'assets/Marcas/nissin lamen marca logo.png' },
            { id: 'logo_panco', name: 'Panco', src: 'assets/Marcas/panco marca logo.png' },
            { id: 'logo_tiojoao', name: 'Tio João', src: 'assets/Marcas/Tio João logo.png' },
            { id: 'logo_suprasoy', name: 'Supra Soy', src: 'assets/Marcas/suprasoy.png' },
            { id: 'logo_kodilar', name: 'Kodilar', src: 'assets/Marcas/kodilar.png' },
            { id: 'logo_naturallife', name: 'Natural Life', src: 'assets/Marcas/naturallife.png' },
            { id: 'logo_unilever', name: 'Unilever', src: 'assets/Marcas/unilever.webp' },
            { id: 'logo_cif', name: 'Cif', src: 'assets/Marcas/cif.png' },
            { id: 'logo_dove', name: 'Dove', src: 'assets/Marcas/dove.png' },
            { id: 'logo_aperol', name: 'Aperol', src: 'assets/Marcas/aperol.webp' },
            { id: 'logo_mantiqueira', name: 'Mantiqueira Brasil', src: 'assets/Marcas/mantiqueira.png' },
            { id: 'logo_pecpao', name: 'Pecpão', src: 'assets/Marcas/pecpao.png' },
            { id: 'logo_aurora', name: 'Aurora', src: 'assets/Marcas/aurora.png' },
            { id: 'logo_colgate', name: 'Colgate', src: 'assets/Marcas/colgate.png' },
            { id: 'logo_parmalat', name: 'Parmalat FIT', src: 'assets/Marcas/Parmalat FIT 2.png' },
            { id: 'logo_cloy', name: 'Cloy', src: 'assets/Marcas/cloy.png' },
            { id: 'logo_dryon', name: 'Dryon', src: 'assets/Marcas/dryon logo.png' },
            { id: 'logo_renata', name: 'Renata', src: 'assets/Marcas/renata.jpg' },
            { id: 'logo_carmed', name: 'Carmed', src: 'assets/Marcas/carmed.png' },
            { id: 'logo_guarana', name: 'Guaraná Antarctica', src: 'assets/Marcas/Guarana.webp' },
            { id: 'logo_stella', name: 'Stella Artois', src: 'assets/Marcas/stella.png' },
            { id: 'logo_h2oh', name: 'H2OH!', src: 'assets/Marcas/H2OH.png' },
            { id: 'logo_gatorade', name: 'Gatorade', src: 'assets/Marcas/gatorade.png' }
        ],
        parceria: [
            { id: 'logo_smartfit', name: 'Smart Fit', src: 'assets/Marcas/smartfit.webp' }
        ]
    };

    function escapeHtmlAttr(str) {
        return String(str || '').replace(/[&<>"']/g, m => ({
            '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#039;'
        }[m]));
    }

    function renderFooterLogos(data) {
        const apoioSection = document.getElementById('footerApoioSection');
        const apoioGrid = document.getElementById('footerApoioGrid');
        const parceriaSection = document.getElementById('footerParceriaSection');
        const parceriaGrid = document.getElementById('footerParceriaGrid');

        const apoioList = Array.isArray(data?.apoio) ? data.apoio.filter(item => item && item.src && item.active !== false) : [];
        const parceriaList = Array.isArray(data?.parceria) ? data.parceria.filter(item => item && item.src && item.active !== false) : [];

        if (apoioGrid && apoioSection) {
            if (apoioList.length === 0) {
                apoioSection.classList.add('hidden');
                apoioGrid.innerHTML = '';
            } else {
                apoioSection.classList.remove('hidden');
                apoioGrid.innerHTML = apoioList.map(logo => `
                    <div class="apoio-card flex items-center justify-center p-3 md:p-4 rounded-2xl bg-white/80 hover:bg-white shadow-sm border border-slate-200/80 transition-all duration-300 hover:shadow-md hover:-translate-y-1 w-full h-20 md:h-24">
                        <img src="${escapeHtmlAttr(logo.src)}" alt="${escapeHtmlAttr(logo.name || 'Marca Apoiadora')}"
                            class="max-h-10 md:max-h-12 max-w-[85%] w-auto h-auto object-contain transition-transform duration-300 hover:scale-105"
                            loading="lazy">
                    </div>
                `).join('');
            }
        }

        if (parceriaGrid && parceriaSection) {
            if (parceriaList.length === 0) {
                parceriaSection.classList.add('hidden');
                parceriaGrid.innerHTML = '';
            } else {
                parceriaSection.classList.remove('hidden');
                parceriaGrid.innerHTML = parceriaList.map(logo => `
                    <div class="apoio-card flex items-center justify-center p-4 md:p-5 rounded-2xl bg-white/80 hover:bg-white shadow-sm border border-slate-200/80 transition-all duration-300 hover:shadow-md hover:-translate-y-1 w-full max-w-[280px] sm:max-w-xs h-24 md:h-28">
                        <img src="${escapeHtmlAttr(logo.src)}" alt="${escapeHtmlAttr(logo.name || 'Marca Parceira')}"
                            class="max-h-12 md:max-h-14 max-w-[85%] w-auto h-auto object-contain transition-transform duration-300 hover:scale-105"
                            loading="lazy">
                    </div>
                `).join('');
            }
        }
    }

    async function loadFooterLogos() {
        try {
            const res = await fetch(`${API_BASE}/api/logos?t=${Date.now()}`);
            if (!res.ok) throw new Error(`HTTP ${res.status}`);
            const data = await res.json();
            renderFooterLogos(data);
        } catch (err) {
            console.warn('API de logos indisponível, usando fallback local:', err);
            renderFooterLogos(FALLBACK_FOOTER_LOGOS);
        }
    }

    loadFooterLogos();
});