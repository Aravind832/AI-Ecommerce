
import csv
import time
import requests
from pathlib import Path
from urllib.parse import urlparse
from email.utils import parsedate_to_datetime
from datetime import datetime, timezone

from products.models import Product

# ==========================================
# NEXORA RESUMABLE IMAGE DOWNLOADER
# ==========================================

BASE_DIR = Path(__file__).resolve().parent
IMAGE_DIR = BASE_DIR / "media" / "products"
REPORT_FILE = BASE_DIR / "product_image_review.csv"

IMAGE_DIR.mkdir(parents=True, exist_ok=True)

API_URL = "https://api.openverse.org/v1/images/"
HEADERS = {"User-Agent": "NEXORA-Ecommerce-ImageManager/1.0"}

ALLOWED_LICENSES = {"cc0", "by", "by-sa"}
REQUEST_DELAY = 5
MAX_RETRIES = 3

FIELDS = [
    "product_id", "product_name", "image_file",
    "creator", "license", "license_url",
    "source", "search_term", "status"
]

# ==========================================
# LOAD PREVIOUS PROGRESS
# ==========================================

records = {}

if REPORT_FILE.exists():
    with open(REPORT_FILE, "r", encoding="utf-8-sig",
              newline="") as f:
        for row in csv.DictReader(f):
            records[str(row["product_id"])] = row

print("Previous progress loaded:", len(records))


def save_report():
    with open(REPORT_FILE, "w", encoding="utf-8-sig",
              newline="") as f:
        writer = csv.DictWriter(f, fieldnames=FIELDS)
        writer.writeheader()
        for key in sorted(records, key=lambda x: int(x)):
            writer.writerow(records[key])


def update_record(product, **changes):
    key = str(product.id)
    row = records.get(key, {})

    defaults = {
        "product_id": product.id,
        "product_name": product.name,
        "image_file": "",
        "creator": "",
        "license": "",
        "license_url": "",
        "source": "",
        "search_term": "",
        "status": ""
    }

    defaults.update(row)
    defaults.update(changes)
    records[key] = defaults
    save_report()


# ==========================================
# RATE LIMIT HANDLING
# ==========================================

class RateLimitReached(Exception):
    pass


def retry_seconds(response):
    value = response.headers.get("Retry-After", "")

    if value.isdigit():
        return int(value)

    if value:
        try:
            target = parsedate_to_datetime(value)
            return max(
                0,
                int((target - datetime.now(timezone.utc)).total_seconds())
            )
        except Exception:
            pass

    return 300


def safe_get(url, params=None):
    for attempt in range(MAX_RETRIES):
        try:
            response = requests.get(
                url,
                params=params,
                headers=HEADERS,
                timeout=35
            )

            if response.status_code == 429:
                wait = retry_seconds(response)

                # Never sit waiting for hours.
                if wait > 300:
                    raise RateLimitReached(
                        f"Openverse requests a {wait}-second wait"
                    )

                print("Rate limited. Waiting", wait, "seconds.")
                time.sleep(wait + 2)
                continue

            if response.status_code >= 500:
                if attempt < MAX_RETRIES - 1:
                    time.sleep(20 * (attempt + 1))
                    continue

            response.raise_for_status()
            return response

        except RateLimitReached:
            raise

        except requests.RequestException as error:
            print("Request error:", error)
            if attempt < MAX_RETRIES - 1:
                time.sleep(15 * (attempt + 1))

    return None


# ==========================================
# DETECT ACTUAL IMAGE FORMAT
# ==========================================

def detect_extension(content, content_type):
    content_type = (content_type or "").lower()

    if content.startswith(b"\xff\xd8\xff"):
        return ".jpg"

    if content.startswith(b"\x89PNG\r\n\x1a\n"):
        return ".png"

    if content.startswith(b"RIFF") and content[8:12] == b"WEBP":
        return ".webp"

    if content.startswith(b"GIF87a") or content.startswith(b"GIF89a"):
        return ".gif"

    beginning = content[:4096].lower()

    if b"<svg" in beginning and (
        b"<?xml" in beginning or b"<svg" in beginning
    ):
        return ".svg"

    if "svg" in content_type:
        return ".svg"

    raise ValueError("Unknown or unsupported image format")


# ==========================================
# SEARCH OPENVERSE
# ==========================================

def search_image(product):
    name = product.name.strip()
    brand = (product.brand or "").strip()

    terms = [name]

    if brand and brand.lower() != "generic":
        terms.append(brand + " " + name)

    for term in dict.fromkeys(terms):
        print("Searching:", term)

        response = safe_get(
            API_URL,
            params={"q": term, "page_size": 10}
        )

        if response is None:
            return None, term

        results = response.json().get("results", [])

        for item in results:
            license_code = (
                item.get("license") or ""
            ).lower().strip()

            if license_code in ALLOWED_LICENSES:
                return item, term

        time.sleep(REQUEST_DELAY)

    return None, ""


# ==========================================
# DOWNLOAD WITHOUT OVERWRITING
# ==========================================

def download_image(product, result):
    response = safe_get(result.get("url"))

    if response is None:
        raise ValueError("Image download failed")

    content = response.content

    if len(content) < 1000:
        raise ValueError("Image file is too small")

    extension = detect_extension(
        content,
        response.headers.get("Content-Type", "")
    )

    destination = IMAGE_DIR / f"product_{product.id}{extension}"

    if destination.exists():
        raise FileExistsError(
            f"File already exists: {destination.name}"
        )

    destination.write_bytes(content)

    return destination.name


# ==========================================
# PROCESS ALL PRODUCTS
# ==========================================

products = Product.objects.order_by("id")

print("\nNEXORA IMAGE SEARCH STARTED")
print("Products:", products.count())
print("Image folder:", IMAGE_DIR)

for product in products:
    print("\n------------------------------")
    print("Product:", product.id, product.name)

    old = records.get(str(product.id), {})

    # Preserve already assigned images.
    if product.image and product.image.name:
        try:
            if product.image.storage.exists(product.image.name):
                print("Assigned image exists. Skipping.")
                update_record(
                    product,
                    image_file=product.image.name,
                    status="EXISTING IMAGE - SKIPPED"
                )
                continue
        except Exception:
            pass

    # Preserve previous downloaded candidates.
    old_file = old.get("image_file", "")
    old_status = old.get("status", "")

    if old_file:
        old_path = IMAGE_DIR / Path(old_file).name

        if old_path.exists():
            print("Previously downloaded file preserved:", old_path.name)
            continue

    # Preserve any file left by an interrupted run.
    existing = list(IMAGE_DIR.glob(f"product_{product.id}.*"))

    if existing:
        print("Existing candidate preserved:", existing[0].name)
        update_record(
            product,
            image_file=existing[0].name,
            status="EXISTING FILE - VERIFY METADATA"
        )
        continue

    try:
        result, search_term = search_image(product)

        if not result:
            print("No suitable licensed result.")
            update_record(
                product,
                search_term=search_term,
                status="NO SUITABLE RESULTS"
            )
            time.sleep(REQUEST_DELAY)
            continue

        filename = download_image(product, result)

        print("Downloaded:", filename)

        update_record(
            product,
            image_file=filename,
            creator=result.get("creator", ""),
            license=result.get("license", ""),
            license_url=result.get("license_url", ""),
            source=result.get("foreign_landing_url", ""),
            search_term=search_term,
            status="REVIEW REQUIRED"
        )

    except RateLimitReached as error:
        print("\nSTOPPING SAFELY:", error)

        update_record(
            product,
            status="RATE LIMITED - RETRY LATER"
        )
        break

    except Exception as error:
        print("Download error:", error)

        update_record(
            product,
            status="DOWNLOAD ERROR: " + str(error)
        )

    time.sleep(REQUEST_DELAY)

print("\n================================")
print("IMAGE SEARCH STOPPED OR COMPLETED")
print("Products in database:", products.count())
print("Progress records:", len(records))
print("Report:", REPORT_FILE)
print("No automatic product image assignments.")
print("================================")
