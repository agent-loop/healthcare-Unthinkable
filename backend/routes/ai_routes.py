from flask import Blueprint, request, jsonify
import os

ai_bp = Blueprint("ai", __name__, url_prefix="/api/ai")

# Groq API config
GROQ_BASE_URL = "https://api.groq.com/openai/v1"
GROQ_MODEL = "groq/compound"


def simple_specialty_recommendation(symptoms: str) -> str:
    """Rule-based specialty recommendation fallback"""
    s = symptoms.lower()
    if any(word in s for word in ["heart", "chest pain", "bp", "blood pressure", "cardiac"]):
        return "Cardiologist"
    if any(word in s for word in ["skin", "rash", "itch", "allergy", "dermatitis", "acne"]):
        return "Dermatologist"
    if any(word in s for word in ["headache", "seizure", "stroke", "numbness", "migraine", "neurological"]):
        return "Neurologist"
    if any(word in s for word in ["fever", "cold", "cough", "flu", "infection"]):
        return "General Physician"
    return "General Physician"


def get_groq_client():
    """Get Groq API client using OpenAI-compatible SDK"""
    groq_api_key = os.getenv("GROK_API_KEY")  # env var name kept as GROK_API_KEY for backward compat
    if not groq_api_key or groq_api_key.startswith("your-"):
        return None
    try:
        from openai import OpenAI
        client = OpenAI(
            api_key=groq_api_key,
            base_url=GROQ_BASE_URL
        )
        return client
    except Exception as e:
        print(f"Groq client initialization error: {e}")
        return None


def groq_recommendation(symptoms: str) -> str:
    """Use Groq API for specialty recommendation"""
    client = get_groq_client()
    if not client:
        return None

    try:
        prompt = f"""Based on the following symptoms, recommend the most appropriate medical specialty.
Symptoms: {symptoms}

Choose exactly one from: Cardiologist, Dermatologist, Neurologist, General Physician, Orthopedist, Gastroenterologist, Ophthalmologist, ENT Specialist

Respond with only the specialty name, nothing else."""

        response = client.chat.completions.create(
            model=GROQ_MODEL,
            messages=[{"role": "user", "content": prompt}],
            max_tokens=30
        )

        specialty = response.choices[0].message.content.strip()
        valid_specialties = ["Cardiologist", "Dermatologist", "Neurologist", "General Physician",
                             "Orthopedist", "Gastroenterologist", "Ophthalmologist", "ENT Specialist"]
        # Match even if response has extra words
        for s in valid_specialties:
            if s.lower() in specialty.lower():
                return s
        return None
    except Exception as e:
        print(f"Groq recommendation error: {e}")
        return None


def generate_pre_visit_summary(symptoms: str):
    """Generate pre-visit summary and urgency level from patient symptoms.
    Returns (summary_text, urgency_level)
    """
    if not symptoms:
        return "No specific symptoms reported.", "Low"

    s_lower = symptoms.lower()
    urgency = "Low"

    # Rule-based urgency detection
    if any(word in s_lower for word in ["chest pain", "stroke", "unconscious", "severe bleeding", "heart attack", "difficulty breathing"]):
        urgency = "Critical"
    elif any(word in s_lower for word in ["high fever", "severe", "numbness", "intense pain", "fracture", "fainting"]):
        urgency = "High"
    elif any(word in s_lower for word in ["vomiting", "migraine", "persistent", "infection", "dizziness", "swelling"]):
        urgency = "Medium"

    # Try Groq if API key present
    client = get_groq_client()
    if client:
        try:
            prompt = f"""Analyse these patient symptoms and return a structured clinical pre-visit summary for the doctor.

Symptoms: {symptoms}

Return in exactly this format (no extra text):
Urgency: <Low | Medium | High | Critical>
Chief Complaint: <one-line chief complaint>
Summary: <2-sentence clinical summary>
Questions:
1. <suggested question for doctor>
2. <suggested question for doctor>
3. <suggested question for doctor>"""

            response = client.chat.completions.create(
                model=GROQ_MODEL,
                messages=[{"role": "user", "content": prompt}],
                max_tokens=300
            )
            content = response.choices[0].message.content.strip()
            lines = content.split("\n")
            ai_urgency = urgency
            ai_summary = f"Patient presents with: {symptoms}."
            for line in lines:
                if line.startswith("Urgency:"):
                    val = line.replace("Urgency:", "").strip()
                    if val in ["Low", "Medium", "High", "Critical"]:
                        ai_urgency = val
                elif line.startswith("Summary:"):
                    ai_summary = line.replace("Summary:", "").strip()
            print(f"Groq pre-visit summary generated. Urgency: {ai_urgency}")
            return ai_summary, ai_urgency
        except Exception as e:
            print(f"Groq pre-visit error: {e}")

    # Fallback rule-based summary
    summary = f"Patient reports the following symptoms: '{symptoms}'. Recommended for pre-visit clinical evaluation."
    return summary, urgency


def generate_post_visit_summary(clinical_notes: str, prescription: str):
    """Generate patient-friendly post-visit summary from doctor notes and prescription"""
    if not clinical_notes and not prescription:
        return "Thank you for your visit. Please follow up if you have any questions."

    # Try Groq if API key present
    client = get_groq_client()
    if client:
        try:
            prompt = f"""Convert these clinical notes into a patient-friendly summary with medication schedule and follow-up steps.

Clinical Notes: {clinical_notes}
Prescription: {prescription}

Write a warm, easy-to-understand summary (3-4 sentences) with:
- What was diagnosed or observed
- Medication schedule (name, dose, frequency) if any
- Follow-up steps"""

            response = client.chat.completions.create(
                model=GROQ_MODEL,
                messages=[{"role": "user", "content": prompt}],
                max_tokens=300
            )
            result = response.choices[0].message.content.strip()
            print("Groq post-visit summary generated.")
            return result
        except Exception as e:
            print(f"Groq post-visit error: {e}")

    # Fallback template-based summary
    summary_parts = []
    if clinical_notes:
        summary_parts.append(f"Doctor's Notes & Advice: {clinical_notes}")
    if prescription:
        summary_parts.append(f"Prescription Details: {prescription}")
    summary_parts.append("Please follow your doctor's instructions carefully. Stay hydrated, rest well, and contact the clinic if your symptoms worsen.")

    return "\n\n".join(summary_parts)


@ai_bp.route("/recommend-doctor", methods=["POST"])
def recommend_doctor():
    data = request.get_json()
    symptoms = data.get("symptoms", "")

    if not symptoms:
        return jsonify({"message": "Symptoms are required"}), 400

    specialty = None
    method = "rule-based"

    # Always try Groq first (single button now)
    try:
        specialty = groq_recommendation(symptoms)
        if specialty:
            method = "groq"
    except Exception as e:
        print(f"Groq recommendation failed: {e}")

    # Fallback to rule-based
    if not specialty:
        specialty = simple_specialty_recommendation(symptoms)

    return jsonify({
        "specialty": specialty,
        "method": method,
        "message": f"Based on your symptoms, we recommend consulting a {specialty}.",
        "symptoms": symptoms,
    }), 200
