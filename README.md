# Музыкальный сервис

Приложение для хранения музыкальных треков.

## Как запустить

1. Установите Node.js.
2. Откройте папку проекта в терминале.
3. Выполните:

```bash
npm install
npm start
```

4. Перейдите на http://localhost:3000

## Настройка Firebase

1. Откройте https://console.firebase.google.com/ и создайте проект.
2. Добавьте Web-приложение (кнопка `</>`).
3. Скопируйте настройки проекта в `public/firebase-config.js`.
4. В Authentication включите Email/Password.
5. В Firestore Database создайте базу данных.
6. В разделе Rules вставьте правила из `firestore.rules` и нажмите Publish.

## Как назначить администратора

1. Зарегистрируйтесь на сайте.
2. В Firebase откройте Authentication → Users и скопируйте UID.
3. Откройте Firestore Database → Data → users.
4. Откройте документ, ID которого совпадает с UID.
5. Поменяйте поле `role` с `user` на `admin` (тип string).
6. Выйдите из приложения и войдите снова.

## Возможности

- Регистрация и вход по email и паролю.
- Администратор добавляет, изменяет и удаляет треки.
- Поиск треков по названию.
- Обычные пользователи не имеют доступа к панели.
- Данные хранятся в Cloud Firestore.

## Docker (необязательно)

```bash
docker build -t music-service .
docker run -p 3000:3000 music-service
```

## GitHub

Создайте пустой репозиторий на GitHub и выполните:

```bash
git init
git add .
git commit -m "Добавлен музыкальный сервис"
git branch -M main
git remote add origin https://github.com/ВАШ_ЛОГИН/music-service.git
git push -u origin main
```

Для задания сделайте минимум 3 коммита.
