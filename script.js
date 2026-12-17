function normalizarChave(texto) {
    if (!texto) return "";
    return texto.normalize("NFKD").replace(/[\u0300-\u036f]/g, "").trim().toLowerCase();
}

function obterSiglaCidade(nomeCidade) {
    if (typeof cidadesSiglas === "undefined") return "";
    if (cidadesSiglas[nomeCidade]) return cidadesSiglas[nomeCidade];
    const alvo = normalizarChave(nomeCidade);
    for (const [k, v] of Object.entries(cidadesSiglas)) {
        if (normalizarChave(k) === alvo) return v;
    }
    return "";
}

function toggleTema() {
    const html = document.documentElement;
    html.setAttribute("data-theme", html.getAttribute("data-theme") === "light" ? "dark" : "light");
}

let currentModule = "login-mac";
let currentSubTab = "login";

function toggleModuleMenu(e) {
    if (e) e.stopPropagation();
    const menu = document.getElementById("module-menu");
    const btn = document.getElementById("module-gear-btn");
    if (!menu) return;
    const abrir = !menu.classList.contains("open");
    menu.classList.toggle("open", abrir);
    if (btn) btn.setAttribute("aria-expanded", String(abrir));
}

function closeModuleMenu() {
    const menu = document.getElementById("module-menu");
    const btn = document.getElementById("module-gear-btn");
    if (menu) menu.classList.remove("open");
    if (btn) btn.setAttribute("aria-expanded", "false");
}

function animar(el) {
    if (!el) return;
    el.classList.remove("is-entering");
    void el.offsetWidth;
    el.classList.add("is-entering");
}

function switchModule(mod) {
    currentModule = mod;
    const tabs = document.getElementById("login-mac-tabs");
    const pLogin = document.getElementById("panel-login");
    const pMac = document.getElementById("panel-mac");
    const pGpon = document.getElementById("panel-gpon");
    const pNext = document.getElementById("panel-next-project");
    const titulo = document.getElementById("app-title");

    ["menu-login-mac", "menu-sip", "menu-next-project"].forEach(id => {
        const el = document.getElementById(id);
        if (el) el.classList.remove("active");
    });
    [pLogin, pMac, pGpon, pNext].forEach(p => { if (p) p.style.display = "none"; });

    if (mod === "sip") {
        document.getElementById("menu-sip")?.classList.add("active");
        if (tabs) tabs.style.display = "none";
        if (pGpon) { pGpon.style.display = "block"; animar(pGpon); }
        if (titulo) titulo.innerText = "GPON SIP Generator";
    } else if (mod === "next-project") {
        document.getElementById("menu-next-project")?.classList.add("active");
        if (tabs) tabs.style.display = "none";
        if (pNext) { pNext.style.display = "block"; animar(pNext); }
        if (titulo) titulo.innerText = "Próximo Projeto";
    } else {
        currentModule = "login-mac";
        document.getElementById("menu-login-mac")?.classList.add("active");
        if (tabs) tabs.style.display = "flex";
        switchTab(currentSubTab);
    }
    closeModuleMenu();
}

function switchTab(tab) {
    currentSubTab = tab === "mac" ? "mac" : "login";
    const tLogin = document.getElementById("tab-login");
    const tMac = document.getElementById("tab-mac");
    const pLogin = document.getElementById("panel-login");
    const pMac = document.getElementById("panel-mac");
    const titulo = document.getElementById("app-title");

    [pLogin, pMac].forEach(p => { if (p) p.style.display = "none"; });
    [tLogin, tMac].forEach(t => { if (t) t.classList.remove("active"); });

    if (currentSubTab === "login") {
        tLogin?.classList.add("active");
        if (pLogin) { pLogin.style.display = "block"; animar(pLogin); }
        if (titulo && currentModule === "login-mac") titulo.innerText = "Gerador de Login";
    } else {
        tMac?.classList.add("active");
        if (pMac) { pMac.style.display = "block"; animar(pMac); }
        if (titulo && currentModule === "login-mac") titulo.innerText = "Formatador de MAC";
    }
}

function selecionarTipo(tipo) {
    const cNeutra = document.getElementById("card-neutra");
    const cPadrao = document.getElementById("card-padrao");
    cNeutra.classList.toggle("active", tipo === "neutra");
    cPadrao.classList.toggle("active", tipo !== "neutra");
    const r = document.querySelector(`input[name="tipo_login"][value="${tipo}"]`);
    if (r) r.checked = true;
    toggleRede(tipo === "neutra");
}

function toggleRede(mostrar) {
    const gRede = document.getElementById("grupo-rede");
    const sRede = document.getElementById("rede");
    const sCidade = document.getElementById("cidade");
    const gAtplus = document.getElementById("grupo-id-atplus");
    const iAtplus = document.getElementById("id_atplus");

    if (mostrar) {
        gRede.style.display = "block";
        sRede.required = true;
        atualizarCidades();
    } else {
        gRede.style.display = "none";
        sRede.required = false;
        sRede.value = "";
        if (gAtplus) gAtplus.style.display = "none";
        if (iAtplus) { iAtplus.required = false; iAtplus.value = ""; }

        sCidade.innerHTML = '<option value="">Selecione...</option>';
        if (typeof cidadesSiglas !== "undefined") {
            Object.entries(cidadesSiglas)
                .sort((a, b) => a[0].localeCompare(b[0], "pt-BR"))
                .forEach(([cidade, sigla]) => {
                    const op = document.createElement("option");
                    op.value = sigla;
                    op.text = cidade;
                    sCidade.appendChild(op);
                });
        }
    }
}

function atualizarCidades() {
    const rede = document.getElementById("rede").value;
    const sCidade = document.getElementById("cidade");
    const gAtplus = document.getElementById("grupo-id-atplus");
    const iAtplus = document.getElementById("id_atplus");

    const isAtplus = rede.toUpperCase().replace(/\s+/g, "").includes("ATPLUS");
    if (gAtplus && iAtplus) {
        gAtplus.style.display = isAtplus ? "block" : "none";
        iAtplus.required = isAtplus;
        if (!isAtplus) iAtplus.value = "";
    }

    sCidade.innerHTML = '<option value="">Selecione...</option>';
    if (typeof redesCidades !== "undefined" && redesCidades[rede]) {
        [...redesCidades[rede]]
            .sort((a, b) => a.localeCompare(b, "pt-BR"))
            .forEach(cidade => {
                const sigla = obterSiglaCidade(cidade);
                if (!sigla) return;
                const op = document.createElement("option");
                op.value = sigla;
                op.text = cidade;
                sCidade.appendChild(op);
            });
    }
}

document.addEventListener("DOMContentLoaded", () => {
    const checked = document.querySelector('input[name="tipo_login"]:checked');
    if (checked && checked.value === "neutra") toggleRede(true);

    document.getElementById("form-login")?.addEventListener("submit", async (e) => {
        e.preventDefault();
        const res = await fetch("/", {
            method: "POST",
            headers: { "X-Requested-With": "XMLHttpRequest" },
            body: new FormData(e.target),
        });
        const d = await res.json();
        document.getElementById("login").textContent = d.login || "-";
        document.getElementById("senha").textContent = d.senha || "-";

        const itemFoto = document.getElementById("item-aguardando-foto");
        const elFoto = document.getElementById("login-aguardando-foto");
        if (d.eh_neutra && d.login_aguardando_foto) {
            elFoto.textContent = d.login_aguardando_foto;
            itemFoto.style.display = "flex";
        } else {
            elFoto.textContent = "";
            itemFoto.style.display = "none";
        }
        document.getElementById("resultado-bloco").style.display = "block";
    });

    document.getElementById("form-mac")?.addEventListener("submit", async (e) => {
        e.preventDefault();
        const res = await fetch("/formatar-mac", { method: "POST", body: new FormData(e.target) });
        const d = await res.json();
        if (!res.ok || d.status === "error") {
            mostrarToast(d.message || "MAC inválido.", true);
            return;
        }
        document.getElementById("mac-linux").textContent = d.linux || "-";
        document.getElementById("mac-windows").textContent = d.windows || "-";
        document.getElementById("mac-cisco").textContent = d.cisco || "-";
        document.getElementById("mac-huawei").textContent = d.huawei || "-";
        document.getElementById("mac-vendor").textContent = d.vendor || "Não encontrado";
        document.getElementById("resultado-mac-bloco").style.display = "block";
    });

    document.querySelectorAll("input[required], select[required]").forEach(el => {
        el.addEventListener("invalid", function () { this.setCustomValidity("falta aqui cabaço"); });
        el.addEventListener("input", function () { this.setCustomValidity(""); });
        el.addEventListener("change", function () { this.setCustomValidity(""); });
    });

    document.addEventListener("click", (e) => {
        const menu = document.getElementById("module-menu");
        const btn = document.getElementById("module-gear-btn");
        if (menu?.classList.contains("open") && !menu.contains(e.target) && !btn?.contains(e.target)) {
            closeModuleMenu();
        }
    });

    document.addEventListener("keydown", (e) => {
        if (e.key === "Escape") closeModuleMenu();
    });
});

function gerarGponConfig(e) {
    e.preventDefault();
    const pon = document.getElementById("gpon-pon").value.trim();
    const onu = document.getElementById("gpon-onu").value.trim();
    const caixa = document.getElementById("gpon-caixa").value.trim();
    const porta = document.getElementById("gpon-porta").value.trim();
    const login = document.getElementById("gpon-login").value.trim();
    const serial = document.getElementById("gpon-serial").value.trim().replace(/[^a-zA-Z0-9]/g, "");
    const vlan = document.getElementById("gpon-vlan").value.trim();
    const sip = document.getElementById("gpon-sip").value.trim();
    const spVoip = document.getElementById("gpon-sp-voip").value.trim();
    const spDados = document.getElementById("gpon-sp-dados").value.trim();

    document.getElementById("gpon-script-out").value = `interface gpon ${pon}
 onu ${onu}
  name "${caixa}|${porta}|${login}"
  serial-number ${serial}
  line-profile SIP_Banda-Maxima_${vlan}
  ipv4 vlan vlan-id 99
  ipv4 dhcp
  ethernet 1
   negotiation
   no shutdown
   native vlan vlan-id ${vlan}
  !
  ethernet 2
   negotiation
   no shutdown
   native vlan vlan-id ${vlan}
  !
  pots 1
   sip-agent-profile SIP
   sip-user-agent
    username ${sip}
    password ${sip}
    user-part-aor ${sip}
   !
  !
 !
!

service-port ${spVoip}
 gpon ${pon} onu ${onu} gem 1 match vlan vlan-id 99 action vlan replace vlan-id 99

service-port ${spDados}
 gpon ${pon} onu ${onu} gem 2 match vlan vlan-id ${vlan} action vlan replace vlan-id ${vlan}`;

    document.getElementById("resultado-gpon-bloco").style.display = "block";
}

function mostrarToast(msg = "Copiado!", erro = false) {
    const t = document.getElementById("toast");
    if (!t) return;
    t.textContent = msg;
    t.style.background = erro ? "#ef4444" : "#10b981";
    t.classList.add("show");
    clearTimeout(t._timer);
    t._timer = setTimeout(() => t.classList.remove("show"), 2000);
}

function copyValue(id) {
    const el = document.getElementById(id);
    if (!el) return;
    const text = el.tagName === "TEXTAREA" || el.tagName === "INPUT" ? el.value : el.innerText;

    if (navigator.clipboard && window.isSecureContext) {
        navigator.clipboard.writeText(text).then(() => mostrarToast());
        return;
    }
    const aux = document.createElement("textarea");
    aux.value = text;
    aux.style.position = "fixed";
    aux.style.opacity = "0";
    document.body.appendChild(aux);
    aux.select();
    document.execCommand("copy");
    document.body.removeChild(aux);
    mostrarToast();
}
