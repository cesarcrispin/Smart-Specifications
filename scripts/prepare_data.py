import json
import re
from pathlib import Path
import pandas as pd

FIXED_RATE = 3630.89
RAW_PATH = Path("data/raw/Mobiles Dataset (2025).csv")
OUT_JSON = Path("web/data/clean_mobiles.json")
OUT_CSV = Path("data/processed/Mobiles Dataset.csv")


def extract_number(value, is_float=False):
    if pd.isna(value):
        return None
    text = str(value).replace(",", "")
    match = re.search(r"(\d+(?:\.\d+)?)", text)
    if not match:
        return None
    num = float(match.group(1))
    return num if is_float else int(round(num))


def main():
    df_raw = pd.read_csv(RAW_PATH, encoding="latin1")
    print(f"Registros originales: {len(df_raw)}")

    col_map = {
        "Company Name": "marca",
        "Model Name": "modelo",
        "Processor": "procesador",
        "Launched Price (USA)": "precio_usd_raw",
        "RAM": "ram_raw",
        "Battery Capacity": "bateria_raw",
        "Screen Size": "pantalla_raw",
        "Back Camera": "camaras_raw",
    }

    df = df_raw.rename(columns=col_map)[list(col_map.values())].copy()

    df["marca"] = df["marca"].astype(str).str.strip()
    df["modelo"] = df["modelo"].astype(str).str.strip()
    df["procesador"] = df["procesador"].fillna("No especificado").astype(str).str.strip()

    df["precio_usd"] = df["precio_usd_raw"].apply(lambda x: extract_number(x, is_float=True))
    df["ram"] = df["ram_raw"].apply(lambda x: extract_number(x, is_float=False))
    df["bateria"] = df["bateria_raw"].apply(lambda x: extract_number(x, is_float=False))
    df["pantalla"] = df["pantalla_raw"].apply(lambda x: extract_number(x, is_float=True))
    df["camaras"] = df["camaras_raw"].apply(lambda x: extract_number(x, is_float=False))

    clean = df[
        ["marca", "modelo", "procesador", "precio_usd", "ram", "bateria", "pantalla", "camaras"]
    ].dropna()

    clean = clean[
        (clean["precio_usd"] > 0)
        & (clean["ram"] > 0)
        & (clean["bateria"] > 0)
        & (clean["pantalla"] > 0)
        & (clean["camaras"] > 0)
    ].drop_duplicates(subset=["marca", "modelo"])

    clean["precio_cop"] = (clean["precio_usd"] * FIXED_RATE).round(2)

    print(f"Registros limpios: {len(clean)} (descartados: {len(df_raw) - len(clean)})")
    print("\nCorrelación con precio_usd (para definir pesos base):")
    print(clean[["precio_usd", "ram", "bateria", "pantalla", "camaras"]].corr()["precio_usd"])

    OUT_CSV.parent.mkdir(parents=True, exist_ok=True)
    OUT_JSON.parent.mkdir(parents=True, exist_ok=True)

    clean.to_csv(OUT_CSV, index=False)
    records = clean.to_dict(orient="records")
    with open(OUT_JSON, "w", encoding="utf-8") as f:
        json.dump(records, f, ensure_ascii=False, indent=2)

    print(f"\nExportado correctamente a {OUT_JSON}")


if __name__ == "__main__":
    main()