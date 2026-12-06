# Fashion Pairing Web

Frontend repository for the Fashion Pairing demo. The browser app will provide the user interface and call the FastAPI backend; business rules, wardrobe data access, and AI behavior stay in the backend.

Supabase Auth will handle sign-in. The frontend will use only the project URL and publishable key, then send the user's access token to FastAPI. It must not access wardrobe tables directly or contain the Supabase secret key.

Frontend framework and MVP screens are intentionally undecided until the product and technical design discussion.
