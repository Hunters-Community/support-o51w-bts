// ISI FILE INI. Nilai di sini dipakai jika environment variable Vercel dengan nama yang sama tidak diisi.
// PENTING: file ini berisi rahasia. Upload ke GitHub hanya jika repo-nya PRIVAT.
export default {
  // --- Firebase Realtime Database ---
  FIREBASE_DB_URL: "https://bisnis-portofolioku-default-rtdb.asia-southeast1.firebasedatabase.app",
  // Tempel seluruh isi file JSON service account di antara kurung kurawal ini (tanpa tanda kutip di luarnya):
  FIREBASE_SERVICE_ACCOUNT: {
      "type": "service_account",
      "project_id": "bisnis-portofolioku",
      "private_key_id": "1ac49e75f4ff27be02ef978b3c366f4c09c910fc",
      "private_key": "-----BEGIN PRIVATE KEY-----\nMIIEvQIBADANBgkqhkiG9w0BAQEFAASCBKcwggSjAgEAAoIBAQDaHYEJktOEoGW9\nu+4jkGU7OLaZ22AO2vjHQWhiXO4+0B7GAg3lHoVTqnMtZRdSsSOzsDadNwyi/Ew7\nHPPfRHM+1qoplfX5p4JRMD69a6WANuOPWdXWmP7E5XwV2USt0UU42t1QZDifJLpF\njOsi44EGyx3/Sfwh+0/pq+kNKTT5ZJSqMZANq+14JF5X6+7smmES0MOTPF5BrSDA\nxf20qIftE5USXF+u3IxrZYWsxnqFwJ9FV9JDjzbDe9H3HSsSJ5kpyUaue1FuLl3h\nMr38PwXq51wnKuGolUlaiLqcxeINiiDxu2jwNRyNroxZdpFnoKantQUmxLn8NUv4\nUalSrVWzAgMBAAECggEASvdLC3xQgMwUS/MUtVqCwKkMcbMpv9FZIjsD4pLoO+SS\nPyIjnnUwBAKYlaiiLIS/rZnKG5z5Fee7V7Hqy/kd1yI22BY3tbfyHW+EkNw3xOqY\nqgOJcLmjDw+E54mGhmtf7FulJ2Va5K/d6du2UYZ6KViUldLa+t8Cp2CzuBdKotBh\nnNb56mRZRt9KIiB9SmCeuVKw92E0mYvxOzy7VIG9Ks/dF6Mc0oH1YzdE5daX/8IL\nHDwEWRc76QKiPVCTbMpQ3QH2BLfFpeiiH+XNwiLvDV3WQxpy/Ey7JMolfTTxukY6\nuWwdQoHjtaN7IuT9f0PqyADzJx2AW5A5y+iVHdVIQQKBgQDzBOxDYqpkKvgkMULK\n8XtfZKPSvmWmjl8vGFSXURwxssgvfRcL+km3v+SupvmsbJLL6KwSNvPtEaqqQ1/k\nWdcca7cttjAkzNr/OInCBV04pI+6pxqhaQp2/aduvp0GxBvJX19lJzed3vDfymHK\nM2RgkNFw2RAEc7a5Qfr/sBU1oQKBgQDlxAp0GdMXOhh5dichPlMDKJLQjbazwm/K\nuvUMIq++M4JZMHt6CHCCWaTdvP1BrYzxK2ycM8xio2lDbwQyn0qR6XzQ5VD0fW5r\nHtAhNWqlwTZS5kjwd7wbevLukTlWOJ9ZPxDq4IOuQzC53PziV1OJp/faW4qM5uu7\nNGtQFZri0wKBgEdw0QvWO4UK5LuvB5Wle8FFUquncTaPcAfmPSfmnkU164eaXGYX\nBAjSjqWRTKCVomnzUnJgWUD+Co/XEp+MkaI3QDhd8LVAy7hvpH+3F/qI1f/nE/sT\naBIm60uxGXRdvlVqhh60crMkUOdZFXpdtUp2CDwGc6D7a2H2tZTo7LNBAoGAQgeu\nwWLSiTBG7FEKOcGBdbzpREoVoV9VZTuJRK2LN+vxn9QRCCb4vl0oxhiT55YKlRxX\noCQ6rnYrwBdda3bfpUMmfZoJQ9nwK5S1V3XUakI2bGiFuaWPR45z1h+iDKdFFA7N\nu9I9xYzFqgRaIGncNgkxb20zSf7q6+fKlz8+PcUCgYEArb8M6BoKEXDhhpesCIwS\n3mcE4TUEDes8nH5iUpg9vWfGYaqNXvY5ob0/dM0zAlp5Zm0VnssoqyVsY/NujMfn\nbhXn4mjmvptZUqAy5sEcztTytXjNg3gwZWuXtwqslsLivZDZJOKLK0oH3U8ElfEg\nWGwes9lDSoUc+nNdamQ4Rag=\n-----END PRIVATE KEY-----\n",
      "client_email": "firebase-adminsdk-fbsvc@bisnis-portofolioku.iam.gserviceaccount.com",
      "client_id": "114416713338116689576",
      "auth_uri": "https://accounts.google.com/o/oauth2/auth",
      "token_uri": "https://oauth2.googleapis.com/token",
      "auth_provider_x509_cert_url": "https://www.googleapis.com/oauth2/v1/certs",
      "client_x509_cert_url": "https://www.googleapis.com/robot/v1/metadata/x509/firebase-adminsdk-fbsvc%40bisnis-portofolioku.iam.gserviceaccount.com",
      "universe_domain": "googleapis.com"
  },

  // --- Telegram ---
  TG_TOKEN: "8829960835:AAGhBs4frf9e0jrfT9dVs3hhCGd0g0ZZoAw", // dari @BotFather
  TG_ADMIN_IDS: "8540651912", // ID Telegram admin, pisahkan koma
  CRON_SECRET: "5cedd34682d070c5f5891b0c3896e13fc8a58503ef64f49c", // teks acak buatanmu, min. 16 karakter

  // --- Tampilan website ---
  // "campur" = pilihan Dukung saja + Request topik | "request" = hanya request | "support" = hanya dukungan
  SITE_MODE: "campur",

  // --- Saweria ---
  SAWERIA_USER: "O51W",
};
