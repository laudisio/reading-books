# 📚 Reading Books App

A simple and modern web application to manage your personal reading list, built with **AWS serverless architecture** and deployed on **GitHub Pages**.

---

## 🚀 Live Demo

👉 https://laudisio.github.io/reading-books/index.html

---

## 🧠 About the Project

This project allows users to:

* 📖 Add books I have read
* 📊 View my reading history
* 🔐 Access a protected admin area with authentication

It was built as a **full-stack serverless project**, focusing on real-world architecture using AWS services.

---

## 🏗️ Architecture

* **Frontend:** HTML, CSS, JavaScript (Vanilla)
* **Backend:** AWS Lambda
* **API:** Amazon API Gateway
* **Database:** Amazon DynamoDB
* **Authentication:** AWS Cognito (JWT)
* **Hosting:** GitHub Pages

---

## 🔐 Authentication Flow

This project uses:

* OAuth 2.0 Authorization Code Flow (Cognito)
* JWT tokens for secure API access
* Protected endpoints via API Gateway Authorizer

---

## 📂 Project Structure

```
/
├── index.html        # Public page
├── admin.html        # Protected admin page
├── admin.js          # Admin logic + auth flow
├── config.js         # App configuration (safe to expose)
├── style.css         # Styling
```

---

## ⚙️ Configuration

The app uses a public config file:

```js
window.APP_CONFIG = {
  apiBaseUrl: "...",
  cognitoDomain: "...",
  clientId: "...",
  userPoolId: "...",
  redirectUri: "...",
  logoutUri: "...",
  region: "...",
};
```

⚠️ **Important:**
This file does NOT contain secrets.
Sensitive data (like client secret or AWS keys) is never exposed.

---

## 🔒 Security

* No secrets stored in frontend
* API protected with JWT Authorizer
* Cognito handles authentication securely
* CORS properly configured

---

## 💡 What I Learned

* AWS serverless architecture (Lambda + API Gateway + DynamoDB)
* Authentication with Cognito (OAuth2 + JWT)
* CORS configuration and debugging
* Frontend + backend integration
* Deploying static apps with GitHub Pages

---

## 👨‍💻 Author

**Rafael Laudisio dos Santos**

* 💼 LinkedIn: https://www.linkedin.com/in/rafael-laudisio/
* 🧑‍💻 GitHub: https://github.com/laudisio

---
