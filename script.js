const PAGE_CONFIG = {
    eventDate: "2026-07-08T08:00:00-03:00",
    distanceA: 5,
    distanceB: 10
};


function updateMainInfos() {
    const eventDate = new Date(PAGE_CONFIG.eventDate);
    const dayEl = document.getElementById("event-day");
    const monthEl = document.getElementById("event-month");
    const distanceAEl = document.getElementById("event-distance-a");
    const distanceBEl = document.getElementById("event-distance-b");

    if (!Number.isNaN(eventDate.getTime()) && dayEl && monthEl) {
        const monthLabel = eventDate
            .toLocaleDateString("pt-BR", { month: "short" })
            .replace(".", "")
            .toUpperCase();

        dayEl.textContent = String(eventDate.getDate()).padStart(2, "0");
        monthEl.textContent = monthLabel;
    }

    if (distanceAEl) {
        distanceAEl.textContent = String(PAGE_CONFIG.distanceA).padStart(2, "0");
    }
    if (distanceBEl) {
        distanceBEl.textContent = String(PAGE_CONFIG.distanceB).padStart(2, "0");
    }
}

function updateCountdown() {
    const target = new Date(PAGE_CONFIG.eventDate).getTime();
    const daysEl = document.getElementById("days-left");
    const clockEl = document.getElementById("countdown-clock");

    if (Number.isNaN(target)) {
        if (daysEl) {
            const digits = daysEl.querySelectorAll(".day-digit");
            digits.forEach(d => d.textContent = "0");
        }
        if (clockEl) {
            clockEl.textContent = "00 : 00 : 00 : 00";
        }
        return;
    }

    const now = Date.now();
    const diff = Math.max(target - now, 0);

    const oneDay = 24 * 60 * 60 * 1000;
    const oneHour = 60 * 60 * 1000;
    const oneMinute = 60 * 1000;
    const oneSecond = 1000;

    const days = Math.floor(diff / oneDay);
    const hours = Math.floor((diff % oneDay) / oneHour);
    const minutes = Math.floor((diff % oneHour) / oneMinute);
    const seconds = Math.floor((diff % oneMinute) / oneSecond);

    const daysStr = String(days).padStart(2, "0");
    if (daysEl) {
        const digits = daysEl.querySelectorAll(".day-digit");
        if (digits.length === 2) {
            digits[0].textContent = daysStr[0];
            digits[1].textContent = daysStr[1];
        }
    }
    if (clockEl) {
        clockEl.textContent = [days, hours, minutes, seconds]
            .map((value) => String(value).padStart(2, "0"))
            .join(" : ");
    }
}

document.querySelectorAll('a[href*="tickets.siuni.com.br"]').forEach(link => {
    link.addEventListener('click', () => {
        fetch(`${API_BASE}/api/click-cta`, { method: 'POST' })
            .catch(err => console.error("Erro ao registrar clique no CTA:", err));
    });
});

function initStagesAccordion() {
    const accordion = document.getElementById("stagesAccordion");
    const cards = document.querySelectorAll("[data-stage-card]");

    if (!accordion || cards.length === 0) {
        return;
    }

    function setActiveCard(activeCard) {
        let hasActive = false;

        cards.forEach((card) => {
            const isActive = card === activeCard;
            card.classList.toggle("is-active", isActive);
            card.setAttribute("aria-expanded", String(isActive));
            const extra = card.querySelector(".stage-extra");
            if (extra) {
                extra.setAttribute("aria-hidden", String(!isActive));
            }
            hasActive = hasActive || isActive;
        });

        accordion.classList.toggle("has-active", hasActive);
    }

    cards.forEach((card) => {
        card.addEventListener("click", (event) => {
            if (event.target.closest(".notify-flag")) {
                return;
            }

            if (event.target.closest(".stage-close")) {
                setActiveCard(null);
                return;
            }

            const isAlreadyActive = card.classList.contains("is-active");
            setActiveCard(isAlreadyActive ? null : card);
        });

        card.addEventListener("keydown", (event) => {
            if (event.key !== "Enter" && event.key !== " ") {
                return;
            }

            event.preventDefault();
            const isAlreadyActive = card.classList.contains("is-active");
            setActiveCard(isAlreadyActive ? null : card);
        });
    });

    setActiveCard(null);
}

updateMainInfos();
updateCountdown();
setInterval(updateCountdown, 1000);
initStagesAccordion();

document.addEventListener('DOMContentLoaded', () => {
    const modal = document.getElementById('notifyModal');
    const openButtons = document.querySelectorAll('.notify-flag');
    const closeButton = document.querySelector('.close-modal');
    const form = document.getElementById('notifyForm');
    const toast = document.getElementById('successToast');

    const nameInput = document.getElementById('userName');
    const phoneInput = document.getElementById('userPhone');
    const emailInput = document.getElementById('userEmail');

    const nameError = document.getElementById('nameError');
    const phoneError = document.getElementById('phoneError');
    const emailError = document.getElementById('emailError');

    openButtons.forEach(btn => {
        btn.addEventListener('click', () => {
            form.reset();
            clearErrors();
            modal.showModal();
            document.body.classList.add('modal-open');
        });
    });

    function closeModal() {
        modal.close();
        document.body.classList.remove('modal-open');
    }

    closeButton.addEventListener('click', closeModal);

    modal.addEventListener('click', (e) => {
        if (e.target === modal) closeModal();
    });

    if (!window.location.search.includes('ref=')) {
        fetch('https://api.alvoradarace.com.br/registrar-acesso-direto', { method: 'POST' })
    }

    phoneInput.addEventListener('input', (e) => {
        let value = e.target.value.replace(/\D/g, "");

        if (value.length > 11) value = value.slice(0, 11);

        if (value.length > 6) {
            value = `(${value.slice(0, 2)}) ${value.slice(2, 7)}-${value.slice(7)}`;
        } else if (value.length > 2) {
            value = `(${value.slice(0, 2)}) ${value.slice(2)}`;
        } else if (value.length > 0) {
            value = `(${value}`;
        }
        e.target.value = value;
        validatePhone();
    });

    nameInput.addEventListener('input', (e) => {
        e.target.value = e.target.value.replace(/[^a-zA-ZÀ-ÿ\s]/g, "");
        validateName();
    });

    emailInput.addEventListener('input', validateEmail);

    function validateName() {
        if (nameInput.value.trim().length < 3) {
            nameError.textContent = "Por favor, insira o seu nome completo.";
            return false;
        }
        nameError.textContent = "";
        return true;
    }

    function validatePhone() {
        const rawPhone = phoneInput.value.replace(/\D/g, "");

        if (rawPhone.startsWith("55")) {
            phoneError.textContent = "Não comece com 55. Use direto o DDD (ex: 21999999999).";
            return false;
        }
        if (rawPhone.length < 10) {
            phoneError.textContent = "Número incompleto. Insira o DDD + número.";
            return false;
        }
        phoneError.textContent = "";
        return true;
    }

    function validateEmail() {
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(emailInput.value.trim())) {
            emailError.textContent = "Insira um endereço de e-mail válido.";
            return false;
        }
        emailError.textContent = "";
        return true;
    }

    function clearErrors() {
        nameError.textContent = "";
        phoneError.textContent = "";
        emailError.textContent = "";
    }

    form.addEventListener('submit', (e) => {
        e.preventDefault();

        const isNameValid = validateName();
        const isPhoneValid = validatePhone();
        const isEmailValid = validateEmail();

        if (isNameValid && isPhoneValid && isEmailValid) {
            modal.close();
            toast.classList.add('show');

            setTimeout(() => {
                toast.classList.remove('show');
            }, 4000);

            console.log("Dados capturados com sucesso:", {
                nome: nameInput.value,
                telefone: phoneInput.value.replace(/\D/g, ""),
                email: emailInput.value
            });
        }
    });
});

document.addEventListener('DOMContentLoaded', () => {
    const linkAbrir = document.getElementById('abrirModal');
    const modal = document.getElementById('modalRegulamento');
    const btnFechar = document.getElementById('fecharModal');
    const conteudoModal = document.getElementById('conteudoRegulamento');
    const body = document.body;

    if (!linkAbrir || !modal) return;

    linkAbrir.addEventListener('click', function (event) {
        event.preventDefault();

        modal.classList.add('active');
        body.classList.add('no-scroll');

        fetch('/paginas/regulamento.html')
            .then(response => {
                if (!response.ok) {
                    throw new Error('Erro ao carregar o regulamento');
                }
                return response.text();
            })
            .then(html => {
                conteudoModal.innerHTML = html;
            })
            .catch(error => {
                conteudoModal.innerHTML = '<p style="color:red;">Não foi possível carregar o regulamento no momento. Tente novamente mais tarde.</p>';
                console.error(error);
            });
    });

    function fecharOModal() {
        modal.classList.remove('active');
        body.classList.remove('no-scroll');
    }

    if (btnFechar) btnFechar.addEventListener('click', fecharOModal);

    modal.addEventListener('click', function (event) {
        if (event.target === modal) {
            fecharOModal();
        }
    });
});


const API_BASE = 'https://api.alvoradarace.com.br';
let etapaSelecionada = "Geral";

window.addEventListener('DOMContentLoaded', () => {
    fetch(`${API_BASE}/registrar-acesso-direto`, { method: 'POST' })
        .catch(err => console.error("Erro ao registrar acesso:", err));
});

document.querySelectorAll('.stage-card').forEach(card => {
    const notifyBtn = card.querySelector('.notify-flag');
    const stageName = card.querySelector('h3')?.innerText || "Geral";

    if (notifyBtn) {
        notifyBtn.addEventListener('click', () => {
            etapaSelecionada = stageName;
        });
    }
});

const notifyForm = document.getElementById('notifyForm');
if (notifyForm) {
    notifyForm.addEventListener('submit', async (e) => {
        e.preventDefault();

        const name = document.getElementById('userName').value;
        const phone = document.getElementById('userPhone').value;
        const email = document.getElementById('userEmail').value;

        if (!name || !phone || !email) return;

        try {
            const response = await fetch(`${API_BASE}/api/notify`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    name: name,
                    phone: phone,
                    email: email,
                    stage: etapaSelecionada
                })
            });

            if (response.ok) {
                const toast = document.getElementById('successToast');
                if (toast) {
                    toast.classList.add('show');
                    setTimeout(() => toast.classList.remove('show'), 4000);
                }

                const modal = document.getElementById('notifyModal');
                if (modal && typeof modal.close === 'function') {
                    modal.close();
                }
                notifyForm.reset();
            }
        } catch (error) {
            console.error("Erro ao enviar dados para a VPS:", error);
        }
    });
}

const cores = [
    "#426AE8",
    "#C40E23",
    "#6323C8",
    "#D54516",
    "#00DC1B"
];

document.querySelectorAll(".menu a").forEach(link => {
    link.addEventListener("mouseenter", () => {
        const cor = cores[Math.floor(Math.random() * cores.length)];
        link.style.backgroundColor = cor;
    });

    link.addEventListener("mouseleave", () => {
        link.style.backgroundColor = "";
    });
});

async function carregarCarrossel() {
    try {
        const resposta = await fetch('https://api.alvoradarace.com.br/api/carousel');
        const dados = await resposta.json();
        const container = document.getElementById('carouselTrack');
        const indicadoresContainer = document.getElementById('carouselIndicators');

        if (!dados.slides || dados.slides.length === 0) {
            document.getElementById('mainCarousel').style.display = 'none';
            return;
        }

        // Renderiza os slides
        container.innerHTML = dados.slides.map(slide => `
            <div class="carousel-slide">
                <a href="${slide.link || '#'}" target="_blank">
                    <picture>
                        <source media="(max-width: 768px)" srcset="${slide.imgMobile || slide.img}">
                        <img src="${slide.img}" alt="Banner Alvorada Race">
                    </picture>
                </a>
            </div>
        `).join('');

        // Gerencia a criação das bolinhas indicadoras
        indicadoresContainer.innerHTML = dados.slides.map((_, i) => `
            <button class="carousel-dot ${i === 0 ? 'active' : ''}" data-index="${i}" aria-label="Ir para slide ${i + 1}"></button>
        `).join('');

        let indiceAtual = 0;
        let temporizador;

        // Função unificada para mudar de slide
        function mudarParaSlide(novoIndice) {
            indiceAtual = novoIndice;
            container.style.transform = `translateX(-${indiceAtual * 100}vw)`;

            // Atualiza a bolinha ativa
            document.querySelectorAll('.carousel-dot').forEach((dot, idx) => {
                dot.classList.toggle('active', idx === indiceAtual);
            });
        }

        // Função para iniciar/reiniciar o tempo automático
        function iniciarAutoPlay() {
            clearInterval(temporizador);
            temporizador = setInterval(() => {
                let proximoIndice = (indiceAtual + 1) % dados.slides.length;
                mudarParaSlide(proximoIndice);
            }, dados.intervalo || 5000);
        }

        // Evento de clique nas bolinhas (Event Delegation)
        indicadoresContainer.addEventListener('click', (e) => {
            if (e.target.classList.contains('carousel-dot')) {
                const indexSelecionado = parseInt(e.target.getAttribute('data-index'));
                mudarParaSlide(indexSelecionado);
                iniciarAutoPlay(); // Reinicia o contador ao clicar manualmente
            }
        });

        iniciarAutoPlay();

    } catch (erro) {
        console.error("Erro ao inicializar carrossel:", erro);
    }
}

document.addEventListener('DOMContentLoaded', carregarCarrossel);

document.addEventListener("DOMContentLoaded", () => {
    // Configuração do Observer de Scroll Geral
    const scrollObserver = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.classList.add("active");
                scrollObserver.unobserve(entry.target); // Anima apenas uma vez
            }
        });
    }, { threshold: 0.15 });

    // Seleciona os blocos de conteúdo gerais e o header
    document.querySelectorAll(".anim-fade, .anim-slide-up").forEach(el => {
        scrollObserver.observe(el);
    });

    // Observer exclusivo para a secção de corridas (efeito cascata/um por um)
    const accordionSection = document.getElementById("stagesAccordion");
    if (accordionSection) {
        const stagesObserver = new IntersectionObserver((entries) => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    const cards = entry.target.querySelectorAll(".stage-card");
                    cards.forEach((card, index) => {
                        setTimeout(() => {
                            card.classList.add("active");
                        }, index * 200); // 200ms de atraso entre cada bloco de corrida
                    });
                    stagesObserver.unobserve(entry.target);
                }
            });
        }, { threshold: 0.2 });
        
        stagesObserver.observe(accordionSection);
    }
});