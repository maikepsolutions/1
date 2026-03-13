#!/usr/bin/env python3
"""
Gestahora AI Service
Servidor de IA + OCR
"""

import os
import base64
import io
from datetime import datetime
from flask import Flask, request, jsonify
from flask_cors import CORS

# ==============================
# CONFIG
# ==============================

app = Flask(__name__)
CORS(app)

PORT = int(os.environ.get("AI_PORT", 5001))
DEBUG = os.environ.get("AI_DEBUG", "false").lower() == "true"

BASE_DIR = os.path.dirname(__file__)
UPLOADS_DIR = os.path.join(BASE_DIR, "uploads")
os.makedirs(UPLOADS_DIR, exist_ok=True)

# ==============================
# TESSERACT AUTO DETECT
# ==============================

try:
    import pytesseract

    tesseract_path = r"C:\Program Files\Tesseract-OCR\tesseract.exe"

    if os.path.exists(tesseract_path):
        pytesseract.pytesseract.tesseract_cmd = tesseract_path

except Exception:
    pass

# ==============================
# OPTIONAL MODULES
# ==============================

AI_AVAILABLE = False
OCR_AVAILABLE = False

try:
    import ai_service
    AI_AVAILABLE = True
except Exception as e:
    print("⚠️ ai_service.py não carregado:", e)

try:
    import ocr_service
    OCR_AVAILABLE = True
except Exception as e:
    print("⚠️ ocr_service.py não carregado:", e)

# ==============================
# HEALTH
# ==============================

@app.route("/health", methods=["GET"])
def health():
    return jsonify({
        "status": "online",
        "ai": AI_AVAILABLE,
        "ocr": OCR_AVAILABLE,
        "timestamp": datetime.now().isoformat()
    })


@app.route("/api/health", methods=["GET"])
def api_health():
    return jsonify({
        "status": "online",
        "ai": AI_AVAILABLE,
        "ocr": OCR_AVAILABLE
    })


@app.route("/api/ia/health", methods=["GET"])
def ia_health():
    return jsonify({
        "status": "online",
        "ai": AI_AVAILABLE
    })

# ==============================
# OCR
# ==============================

@app.route("/api/ia/ocr/processar", methods=["POST"])
def ocr_processar():

    if not OCR_AVAILABLE:
        return jsonify({"erro": "OCR não disponível"}), 500

    data = request.json

    if not data:
        return jsonify({"erro": "Dados não fornecidos"}), 400

    # PROCESSAR TEXTO DIRETO
    if "texto" in data:
        resultado = ocr_service.processar_fatura_texto(data["texto"])
        return jsonify(resultado)

    # PROCESSAR IMAGEM
    if "imagem_base64" in data:

        try:

            from PIL import Image

            imagem_data = base64.b64decode(data["imagem_base64"])
            imagem = Image.open(io.BytesIO(imagem_data))

            temp_path = os.path.join(
                UPLOADS_DIR,
                f"temp_{datetime.now().timestamp()}.png"
            )

            imagem.save(temp_path)

            resultado = ocr_service.ocr_fatura.processar_imagem(temp_path)
            validacao = ocr_service.ocr_fatura.validar_dados(resultado)

            os.remove(temp_path)

            from dataclasses import asdict

            return jsonify({
                "sucesso": True,
                "dados": asdict(resultado),
                "validacao": validacao
            })

        except Exception as e:
            return jsonify({"erro": str(e)}), 500

    return jsonify({"erro": "Envie texto ou imagem_base64"}), 400


# ==============================
# BANCO DE HORAS
# ==============================

@app.route("/api/ia/banco-horas/analisar", methods=["POST"])
def analisar_banco_horas():

    data = request.json
    registos = data.get("registos", [])
    funcionarios = data.get("funcionarios", [])

    if not registos:
        return jsonify({"erro": "Nenhum registo fornecido"}), 400

    import pandas as pd

    df = pd.DataFrame(registos)

    analises = {
        "total_funcionarios": len(funcionarios),
        "total_registos": len(registos),
        "horas_por_funcionario": {}
    }

    for func in funcionarios:

        func_id = func.get("id")
        nome = func.get("nome")

        registos_func = df[df["funcionario_id"] == func_id]

        entradas = registos_func[
            registos_func["tipo"] == "entrada"
        ]["total_minutos"].sum()

        saidas = registos_func[
            registos_func["tipo"] == "saida"
        ]["total_minutos"].sum()

        saldo = entradas - saidas

        analises["horas_por_funcionario"][nome] = {
            "saldo_minutos": int(saldo),
            "saldo_horas": round(saldo / 60, 2)
        }

    return jsonify({
        "sucesso": True,
        "analises": analises
    })


# ==============================
# ASSISTENTE IA
# ==============================

@app.route("/api/ia/assistente/perguntar", methods=["POST"])
def assistente_perguntar():

    data = request.json
    pergunta = data.get("pergunta", "").lower()
    contexto = data.get("contexto", {})

    if "ajuda" in pergunta:

        resposta = """
Posso ajudar com:

• análise de faturas
• previsão de fluxo de caixa
• banco de horas
• classificação de fornecedores
"""

    elif "total" in pergunta:

        faturas = contexto.get("faturas_pendentes", [])
        total = sum(float(f.get("valor", 0)) for f in faturas)

        resposta = f"Total a pagar: {total:.2f}€"

    else:

        resposta = "Não percebi. Escreve 'ajuda'."

    return jsonify({
        "sucesso": True,
        "resposta": resposta
    })


# ==============================
# START SERVER
# ==============================

if __name__ == "__main__":

    print("🤖 Gestahora AI Service")
    print(f"📡 Porta: {PORT}")
    print(f"🧠 IA disponível: {AI_AVAILABLE}")
    print(f"📄 OCR disponível: {OCR_AVAILABLE}")
    print("-" * 40)

    print("Endpoints:")
    print(" /health")
    print(" /api/health")
    print(" /api/ia/health")
    print(" /api/ia/ocr/processar")
    print(" /api/ia/banco-horas/analisar")
    print(" /api/ia/assistente/perguntar")

    print("-" * 40)

    app.run(host="0.0.0.0", port=PORT, debug=DEBUG)