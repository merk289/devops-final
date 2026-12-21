# DevOps Final Project

[![CI/CD](https://github.com/merk289/devops-final/actions/workflows/ci-cd.yml/badge.svg?branch=main)](https://github.com/merk289/devops-final/actions/workflows/ci-cd.yml)

Node.js 20 обслуживает HTTP-запросы. Prometheus каждые 5 секунд собирает метрики приложения, а Grafana показывает доступность, число запросов, расход памяти и частоту обращений к маршрутам.

**[Отчёт со скриншотами и журналами проверок](docs/README.md)** · [Pull request](https://github.com/merk289/devops-final/pull/1) · [Запуски CI/CD](https://github.com/merk289/devops-final/actions)

## Запуск через Docker Compose

Из каталога проекта выполните команды в Linux или Ubuntu под WSL 2 с Docker Engine и Compose v2 или новее.

```bash
docker compose up -d
docker compose ps
curl -i http://localhost:3002/
curl -i http://localhost:3002/health
curl -s http://localhost:3002/metrics | grep -E '^(http_requests_total|process_cpu_user_seconds_total)'
```

| Адрес | Что проверить |
| --- | --- |
| [GET /](http://localhost:3002/) | Строка `DevOps Final Project` |
| [GET /health](http://localhost:3002/health) | JSON `{"status":"ok"}` |
| [GET /metrics](http://localhost:3002/metrics) | Метрики `collectDefaultMetrics` и счётчик `http_requests_total` с метками `route` и `status` |
| [Prometheus](http://localhost:9090/targets) | Через несколько секунд цель `app:3000` получает статус UP |
| [Grafana](http://localhost:3001/) | Главная панель с данными Prometheus. Для просмотра вход не нужен |
| [Подключение Grafana](http://localhost:3001/api/datasources/uid/prometheus/health) | Ответ содержит `"status":"OK"` |

Порты опубликованы только на loopback. Приложение слушает порт 3000 внутри сети Compose. На хосте по умолчанию используется 3002, чтобы не занимать 3000. Для ручного запуска можно задать `APP_PORT`. Учебная конфигурация Grafana разрешает анонимный просмотр и предназначена для локальной машины.

Остановка через `docker compose down` сохраняет именованные тома. После правок кода используйте `docker compose up -d --build`.

## Тесты и публикация

```bash
npm ci
npm run lint
npm test
```

HTTP-тесты запускают сервер на свободном порту. При наличии `TEST_DATABASE_URL` дополнительный тест подключается к PostgreSQL и выполняет `SELECT 1`. В GitHub Actions для этого поднимается отдельный сервис PostgreSQL 16 с проверкой готовности.

[Workflow](.github/workflows/ci-cd.yml) выполняет `lint → test` на push и pull request в `main` и `develop`. Для слияния в защищённую ветку `main` нужны актуальная ветка PR и обе успешные проверки. Только push в `main` запускает `build-and-push`. Он публикует образ `ghcr.io/merk289/devops-final` с тегами `latest` и полным SHA коммита, затем проверяет оба манифеста в реестре. Для чтения закрытого пакета GHCR нужна авторизация. Compose собирает приложение локально и не требует доступа к пакету.

## Развёртывание через Ansible

Плейбук рассчитан на Ubuntu 24.04 с systemd. Выполняйте из корня репозитория. При запуске от root уберите `-K`, иначе введите пароль sudo.

```bash
sudo apt-get update
sudo apt-get install -y ansible-core
ansible-playbook -i localhost, deploy.yml -K
ansible-playbook -i localhost, deploy.yml -K
sudo docker compose -f /opt/devops-final/docker-compose.yml ps
```

Плейбук устанавливает недостающие компоненты Docker, копирует файлы сборки и мониторинга в `/opt/devops-final`, запускает Compose и проверяет API. Оба способа запуска используют один проект `devops-final`. После Ansible управляйте стеком из `/opt/devops-final`. При повторном запуске без изменений ожидается `changed=0`, `unreachable=0`, `failed=0`.
