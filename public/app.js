
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js";

import {
  getAuth,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  onAuthStateChanged,
  signOut
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";

import {
  getFirestore,
  doc,
  getDoc,
  setDoc,
  collection,
  addDoc,
  getDocs,
  updateDoc,
  deleteDoc,
  serverTimestamp
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";

import { firebaseConfig } from "./firebase-config.js";

const $ = (id) => document.getElementById(id);

const authView = $("auth-view");
const deniedView = $("denied-view");
const adminView = $("admin-view");
const headerUser = $("header-user");

let mode = "login";
let userNow = null;
let tracks = [];

const ready = Object.values(firebaseConfig).every(
  value => typeof value === "string" &&
    value.length > 0 &&
    !value.startsWith("YOUR_")
);

function show(view) {
  [authView, deniedView, adminView].forEach(element => {
    element.classList.add("hidden");
  });

  view.classList.remove("hidden");
}

function authError(error) {
  const messages = {
    "auth/email-already-in-use": "Этот email уже зарегистрирован.",
    "auth/invalid-email": "Неверный email.",
    "auth/weak-password": "Пароль должен содержать минимум 6 символов.",
    "auth/invalid-credential": "Неверный email или пароль.",
    "auth/too-many-requests": "Слишком много попыток. Попробуйте позже.",
    "auth/network-request-failed": "Проверьте подключение к интернету."
  };

  return messages[error.code] || "Ошибка. Проверьте настройки Firebase.";
}

function setMode(newMode) {
  mode = newMode;

  $("login-tab").classList.toggle("active", mode === "login");
  $("register-tab").classList.toggle("active", mode === "register");

  $("auth-submit").textContent =
    mode === "login" ? "Войти" : "Создать аккаунт";

  $("password").autocomplete =
    mode === "login" ? "current-password" : "new-password";

  $("auth-message").textContent = "";
}

$("login-tab").addEventListener("click", () => setMode("login"));
$("register-tab").addEventListener("click", () => setMode("register"));

if (!ready) {
  show(authView);

  $("auth-message").textContent =
    "Заполните public/firebase-config.js данными своего Firebase-проекта.";

  $("auth-submit").disabled = true;

} else {

  const app = initializeApp(firebaseConfig);
  const auth = getAuth(app);
  const db = getFirestore(app);

  // Регистрация и авторизация

  $("auth-form").addEventListener("submit", async (event) => {
    event.preventDefault();

    $("auth-submit").disabled = true;
    $("auth-message").textContent = "";

    try {
      const email = $("email").value.trim();
      const password = $("password").value;

      if (mode === "register") {

        const credential = await createUserWithEmailAndPassword(
          auth,
          email,
          password
        );

        await setDoc(doc(db, "users", credential.user.uid), {
          email: credential.user.email,
          role: "user",
          createdAt: serverTimestamp()
        });

      } else {

        await signInWithEmailAndPassword(auth, email, password);

      }

    } catch (error) {
      $("auth-message").textContent = authError(error);
      console.error(error);

    } finally {
      $("auth-submit").disabled = false;
    }
  });

  // Выход из аккаунта

  $("logout-button").addEventListener("click", async () => {
    try {
      await signOut(auth);
    } catch (error) {
      console.error(error);
    }
  });

  // Проверка пользователя и его роли

  onAuthStateChanged(auth, async (user) => {
    userNow = user;

    if (!user) {
      headerUser.classList.add("hidden");
      headerUser.classList.remove("flex");

      show(authView);
      return;
    }

    headerUser.classList.remove("hidden");
    headerUser.classList.add("flex");

    $("user-email").textContent = user.email || "";

    try {
      const userRef = doc(db, "users", user.uid);
      let snapshot = await getDoc(userRef);

      if (!snapshot.exists()) {
        await setDoc(userRef, {
          email: user.email,
          role: "user",
          createdAt: serverTimestamp()
        });

        snapshot = await getDoc(userRef);
      }

      if (snapshot.data().role === "admin") {
        show(adminView);
        await loadTracks();
      } else {
        show(deniedView);
      }

    } catch (error) {
      show(deniedView);

      deniedView.querySelector("p").textContent =
        "Не удалось проверить права. Проверьте правила Firestore.";

      console.error(error);
    }
  });

  // Загрузка треков из Firestore

  async function loadTracks() {
    try {
      const snapshot = await getDocs(collection(db, "tracks"));

      tracks = snapshot.docs.map(item => ({
        id: item.id,
        ...item.data()
      }));

      tracks.sort((a, b) =>
        (a.title || "").localeCompare(b.title || "", "ru")
      );

      render();

    } catch (error) {
      $("tracks-list").innerHTML = `
        <tr>
          <td colspan="5" class="p-8 text-center text-rose-600">
            Ошибка загрузки. Проверьте права Firestore.
          </td>
        </tr>
      `;

      console.error(error);
    }
  }

  // Отображение таблицы и поиск

  function render() {
    const query = $("search-track").value
      .trim()
      .toLocaleLowerCase("ru");

    const shown = tracks.filter(track =>
      (track.title || "")
        .toLocaleLowerCase("ru")
        .includes(query)
    );

    const body = $("tracks-list");

    $("track-count").textContent =
      `Показано: ${shown.length} из ${tracks.length}`;

    body.replaceChildren();

    if (shown.length === 0) {
      const row = document.createElement("tr");
      const cell = document.createElement("td");

      cell.colSpan = 5;
      cell.className = "px-6 py-10 text-center text-slate-500";

      cell.textContent = query
        ? "Ничего не найдено."
        : "Треков пока нет. Добавьте первую запись.";

      row.append(cell);
      body.append(row);

      return;
    }

    shown.forEach(track => {
      const row = document.createElement("tr");
      row.className = "hover:bg-slate-50";

      [
        track.title,
        track.artist,
        track.album,
        formatDuration(track.duration)
      ].forEach(value => {
        const cell = document.createElement("td");

        cell.className = "px-6 py-4";
        cell.textContent = value || "—";

        row.append(cell);
      });

      const actions = document.createElement("td");
      actions.className = "px-6 py-3";

      const buttons = document.createElement("div");
      buttons.className = "flex justify-end gap-2";

      const edit = document.createElement("button");

      edit.className =
        "rounded-lg border border-slate-300 px-3 py-2 text-xs hover:bg-slate-100";

      edit.textContent = "Изменить";
      edit.addEventListener("click", () => beginEdit(track));

      const removeButton = document.createElement("button");

      removeButton.className =
        "rounded-lg border border-rose-200 px-3 py-2 text-xs text-rose-700 hover:bg-rose-50";

      removeButton.textContent = "Удалить";
      removeButton.addEventListener("click", () => removeTrack(track));

      buttons.append(edit, removeButton);
      actions.append(buttons);
      row.append(actions);

      body.append(row);
    });
  }

  // ВАЖНО: обработчик поиска находится внутри блока else,
  // где объявлена функция render().

  $("search-track").addEventListener("input", render);

  // Добавление и изменение треков

  $("track-form").addEventListener("submit", async (event) => {
    event.preventDefault();

    if (!userNow) return;

    const id = $("track-id").value;
    const duration = Number($("track-duration").value);

    const data = {
      title: $("track-title").value.trim(),
      artist: $("track-artist").value.trim(),
      album: $("track-album").value.trim(),
      duration
    };

    if (
      !data.title ||
      !data.artist ||
      !data.album ||
      !Number.isInteger(duration) ||
      duration < 1 ||
      duration > 86400
    ) {
      message("Заполните все поля корректно.", false);
      return;
    }

    $("save-track").disabled = true;

    try {
      if (id) {

        await updateDoc(doc(db, "tracks", id), data);
        message("Изменения сохранены.", true);

      } else {

        await addDoc(collection(db, "tracks"), {
          ...data,
          createdAt: serverTimestamp()
        });

        message("Трек добавлен.", true);
      }

      resetForm();
      await loadTracks();

    } catch (error) {
      message("Не удалось сохранить. Проверьте права доступа.", false);
      console.error(error);

    } finally {
      $("save-track").disabled = false;
    }
  });

  // Заполнение формы для редактирования

  function beginEdit(track) {
    $("track-id").value = track.id;
    $("track-title").value = track.title || "";
    $("track-artist").value = track.artist || "";
    $("track-album").value = track.album || "";
    $("track-duration").value = track.duration || "";

    $("form-heading").textContent = "Форма изменения данных";
    $("save-track").textContent = "Сохранить";

    $("cancel-edit").classList.remove("hidden");

    window.scrollTo({
      top: 0,
      behavior: "smooth"
    });
  }

  // Удаление трека

  async function removeTrack(track) {
    if (!confirm(`Удалить трек «${track.title}»?`)) {
      return;
    }

    try {
      await deleteDoc(doc(db, "tracks", track.id));

      message("Трек удалён.", true);

      await loadTracks();

    } catch (error) {
      message("Не удалось удалить запись.", false);
      console.error(error);
    }
  }

  // Сброс формы

  function resetForm() {
    $("track-form").reset();

    $("track-id").value = "";

    $("form-heading").textContent =
      "Форма добавления данных";

    $("save-track").textContent = "Добавить";

    $("cancel-edit").classList.add("hidden");
  }

  $("cancel-edit").addEventListener("click", resetForm);

  // Сообщения пользователю

  function message(text, success) {
    $("track-message").textContent = text;

    $("track-message").className =
      `mt-3 min-h-5 text-sm ${
        success ? "text-emerald-700" : "text-rose-600"
      }`;
  }
}

// Форматирование длительности

function formatDuration(value) {
  const seconds = Number(value);

  if (!Number.isFinite(seconds) || seconds < 0) {
    return "—";
  }

  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
}
