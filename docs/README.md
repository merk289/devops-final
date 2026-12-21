# DevOps Final Project · результаты проверок

## 1. Приложение и Docker

Стек запущен командой `docker compose up -d` в Ubuntu 24.04 под WSL 2. Ниже показан результат проверки после развёртывания того же стека через Ansible. У всех трёх маршрутов код 200. На снимке отчёта приведены вывод Docker Compose и фрагменты ответов HTTP.

![Контейнеры, HTTP-ответы и проверка источника данных Grafana](screenshots/app.png)

Prometheus опрашивает `http://app:3000/metrics` по внутренней сети Compose. Из одной настроенной цели доступна одна.

![Prometheus — цель app в состоянии UP](screenshots/prometheus.png)

Панель Grafana на порту 3001 получает данные из автоматически настроенного источника Prometheus. Для показателя доступности используется запрос `up{job="app"}`.

![Панель Grafana с данными приложения](screenshots/grafana.png)

## 2. GitHub Actions и GHCR

На [push в develop](https://github.com/merk289/devops-final/actions/runs/50820369316) и [pull request в main](https://github.com/merk289/devops-final/actions/runs/50820379970) прошли `lint` и `test`. Условие публикации исключает запуск `build-and-push` на этих событиях.

![Проверки на pull request](screenshots/pr.png)

Защита ветки требует PR и двух успешных проверок. В проекте один автор, поэтому обязательных одобрений нет. На снимке отчёта показаны поля ответа GitHub API и строки журнала тестов с PostgreSQL.

![Защита ветки и пять успешных тестов](screenshots/checks.png)

[PR № 1](https://github.com/merk289/devops-final/pull/1) слит в `main`.

![Слияние develop в main](screenshots/merge.png)

В [запуске № 5](https://github.com/merk289/devops-final/actions/runs/50820593870) прошли все три задания.

![Успешная сборка и публикация в main](screenshots/main.png)

В [журнале публикации](https://github.com/merk289/devops-final/actions/runs/50820593870/job/156842399553) команды `docker push` и `docker buildx imagetools inspect` подтвердили одинаковый digest для двух тегов. Снимок отчёта относится к коммиту `e031250`. При каждом следующем push в `main` тег `latest` обновляется.

![Подтверждение тегов по журналу GHCR](screenshots/ghcr.png)

## 3. Ansible

Плейбук запускался локально командой `ansible-playbook -i localhost, deploy.yml` от root. Docker, Compose и Buildx уже были установлены, поэтому установка пакетов пропущена.

| Запуск после изменения панели Grafana | ok | changed | unreachable | failed |
| --- | ---: | ---: | ---: | ---: |
| [Применение конфигурации](logs/deploy-1.txt) | 11 | 2 | 0 | 0 |
| [Повтор без изменений](logs/deploy-2.txt) | 11 | 0 | 0 | 0 |

При первом запуске плейбук дождался первого успешного сбора метрик. Строки `RETRYING` отражают ожидание этой проверки. При повторном запуске все три идентификатора контейнеров остались прежними.

![Конец журналов двух последовательных запусков Ansible](screenshots/ansible.png)
