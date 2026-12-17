from datetime import datetime
import os
import re
from flask import Flask, jsonify, render_template, request, send_from_directory
from constantes import CIDADES, OUI_LOCAL, REDES, REDES_CIDADES, normalizar_texto, resolver_cidade

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
app = Flask(__name__, template_folder=BASE_DIR)


def limpar(texto: str) -> str:
    return re.sub(r"[^a-zA-Z0-9\s-]", "", normalizar_texto(texto))


def limpar_mac(mac: str) -> str:
    return re.sub(r"[^0-9A-Fa-f]", "", mac or "").upper()


def buscar_vendor(mac_limpo: str) -> str:
    if not mac_limpo or len(mac_limpo) < 6:
        return "Fabricante não identificado"
    return OUI_LOCAL.get(mac_limpo[:6].upper(), "Fabricante não identificado")


def gerar_credenciais(nome: str, tipo_login: str, rede: str, cidade: str, id_atplus: str) -> dict:
    nome_limpo = limpar(nome).replace("-", " ").strip()
    partes = [p for p in nome_limpo.split() if p]

    primeiro = partes[0].lower() if partes else ""
    ultimo = partes[-1].lower() if len(partes) > 1 else ""
    sigla = resolver_cidade(cidade)
    id_limpo = limpar(id_atplus).replace(" ", "")
    rede_limpa = limpar(rede).lower().replace(" ", "").replace("-", "")

    eh_neutra = tipo_login != "padrao"
    eh_atplus = eh_neutra and ("atplus" in rede_limpa)

    if not eh_neutra:
        login = f"{primeiro}.{ultimo}.{sigla}" if ultimo else f"{primeiro}.{sigla}"
        p_letra = primeiro[0] if primeiro else ""
        u_letra = ultimo[0] if ultimo else ""
        senha = f"{p_letra}{u_letra}{datetime.now().year}"
        login_foto = ""
    elif eh_atplus:
        login = f"{primeiro}.{id_limpo}.{sigla}.atplus".strip(".")
        nome_hifen = "-".join(p.upper() for p in partes)
        senha = f"{nome_hifen}|{id_limpo}" if id_limpo else nome_hifen
        login_foto = f"{login}-AGUARDANDO-FOTO" if login else ""
    else:
        base = f"{primeiro}.{ultimo}.{sigla}" if ultimo else f"{primeiro}.{sigla}"
        login = f"{base}.{rede_limpa}".strip(".")
        senha = "-".join(p.upper() for p in partes)
        login_foto = f"{login}-AGUARDANDO-FOTO" if login else ""

    return {
        "login": login,
        "login_aguardando_foto": login_foto,
        "senha": senha,
        "eh_neutra": eh_neutra,
    }


@app.route("/script.js")
def servir_js():
    return send_from_directory(BASE_DIR, "script.js")


@app.route("/", methods=["GET", "POST"])
def index():
    tipo_login = "neutra"
    resultado = False
    dados = {"login": "", "login_aguardando_foto": "", "senha": "", "eh_neutra": True}

    if request.method == "POST":
        nome = request.form.get("nome", "")
        tipo_login = request.form.get("tipo_login", "neutra")
        rede = request.form.get("rede", "")
        cidade = request.form.get("cidade", "")
        id_atplus = request.form.get("id_atplus", "").strip()

        dados = gerar_credenciais(nome, tipo_login, rede, cidade, id_atplus)
        resultado = True

        if request.headers.get("X-Requested-With") == "XMLHttpRequest" or request.accept_mimetypes.accept_json:
            return jsonify({"status": "success", **dados})

    return render_template(
        "index.html",
        redes=REDES,
        cidades=CIDADES,
        redes_cidades=REDES_CIDADES,
        tipo_login=tipo_login,
        resultado=resultado,
        login=dados["login"],
        login_aguardando_foto=dados["login_aguardando_foto"],
        senha=dados["senha"],
    )


@app.route("/formatar-mac", methods=["POST"])
def formatar_mac():
    mac_limpo = limpar_mac(request.form.get("mac", ""))
    if len(mac_limpo) != 12:
        return jsonify({"status": "error", "message": "Endereço MAC inválido."}), 400

    pares = [mac_limpo[i : i + 2] for i in range(0, 12, 2)]
    grupos4 = [mac_limpo[i : i + 4] for i in range(0, 12, 4)]

    return jsonify({
        "status": "success",
        "cisco": ".".join(grupos4).lower(),
        "linux": ":".join(pares).lower(),
        "windows": "-".join(pares).upper(),
        "huawei": "-".join(grupos4).upper(),
        "vendor": buscar_vendor(mac_limpo),
    })


if __name__ == "__main__":
    app.run(debug=True)
