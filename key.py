import hmac
import hashlib
import base64
import json
import secrets
import time

def base64url_encode(data):
    if isinstance(data, dict):
        data = json.dumps(data, separators=(',', ':')).encode('utf-8')
    elif isinstance(data, str):
        data = data.encode('utf-8')
    
    encoded = base64.urlsafe_b64encode(data).decode('utf-8')
    return encoded.rstrip('=')

def generate_jwt(role, secret):
    header = {"alg": "HS256", "typ": "JWT"}
    
    # Valid for 10 years
    now = int(time.time())
    exp = now + (10 * 365 * 24 * 60 * 60)
    
    payload = {
        "role": role,
        "iss": "supabase",
        "iat": now,
        "exp": exp
    }

    unsigned_token = f"{base64url_encode(header)}.{base64url_encode(payload)}"
    
    signature = hmac.new(
        secret.encode('utf-8'),
        unsigned_token.encode('utf-8'),
        hashlib.sha256
    ).digest()
    
    signed_token = f"{unsigned_token}.{base64url_encode(signature)}"
    return signed_token

# 1. Generate a secure random JWT Secret (32 bytes)
jwt_secret = secrets.token_urlsafe(32)

# 2. Generate other random passwords
postgres_password = secrets.token_urlsafe(16)
dashboard_password = secrets.token_urlsafe(12)

# 3. Generate the Supabase Keys
anon_key = generate_jwt("anon", jwt_secret)
service_role_key = generate_jwt("service_role", jwt_secret)

print("-" * 50)
print("COPY THESE TO YOUR .env FILES")
print("-" * 50)
print(f"JWT_SECRET={jwt_secret}")
print(f"ANON_KEY={anon_key}")
print(f"SERVICE_ROLE_KEY={service_role_key}")
print("-" * 50)
print(f"POSTGRES_PASSWORD={postgres_password}")
print(f"DASHBOARD_PASSWORD={dashboard_password}")
print("-" * 50)

# Verify for the user
print("\nVerification: To test, paste the ANON_KEY into jwt.io and")
print(f"use the JWT_SECRET as the secret. It WILL show 'Signature Verified'.")