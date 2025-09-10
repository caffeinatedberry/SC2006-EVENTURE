<h1 align="center">Eventure</h1>

<div align="center">
<p>NTU AY2025/26 Semester 1 | 2006-SCSA-100 Group Project</p>

<p align="center">
<a href="#introduction">Introduction</a> &nbsp;&bull;&nbsp;
<a href="#project-structure">Project Structure</a> &nbsp;&bull;&nbsp;
<a href="#team-members">Team Members</a> &nbsp;&bull;&nbsp;
<a href="#getting-started">Getting Started</a>
</p>
</div>

## Introduction
This project is developed as part of the SC2006, Software Engineering, module assignment at Nanyang Technological University, Singapore. 


## Project Structure
- `lab1`: Stores the deliverables for Lab#1 (*Functional & Non-functional Requirements, Data Dictionary, Use Case Model, and UI mockup*).
- `backend`: Django REST API backend files (*includes models, serialisers, views, URL routes, etc*).
- `frontend`: Next.js web application frontend files (*includes routes/pages, components, styles, etc*).


## Team Members

| **Name**                 | **GitHub Profile**                                  | **Email Address**        |
|--------------------------|-----------------------------------------------------|--------------------------|
| Suresh Visrut            | [![GitHub Badge](https://img.shields.io/badge/visrutsuresh-%23181717?logo=github)](https://github.com/visrutsuresh) | VISRUT001@e.ntu.edu.sg   |
| Gerald Koh               | [![GitHub Badge](https://img.shields.io/badge/callmegerlad-%23181717?logo=github)](https://github.com/callmegerlad) | GKOH015@e.ntu.edu.sg |
| Koh Wei Zhe              | [![GitHub Badge](https://img.shields.io/badge/kwz5-%23181717?logo=github)](https://github.com/kwz5) | KOHW0098@e.ntu.edu.sg    |
| Sherry Oh                | [![GitHub Badge](https://img.shields.io/badge/caffeinatedberry-%23181717?logo=github)](https://github.com/caffeinatedberry) | OH0001RY@e.ntu.edu.sg    |
| Saffanah D/O Mubarak Ali | [![GitHub Badge](https://img.shields.io/badge/saff1511-%23181717?logo=github)](https://github.com/saff1511) | SAFFANAH001@e.ntu.edu.sg |
| Zou Ning                 | [![GitHub Badge](https://img.shields.io/badge/znzy0414-%23181717?logo=github)](https://github.com/znzy0414) | ZOUN0002@e.ntu.edu.sg    |


## Tech Stack

![Django Badge](https://img.shields.io/badge/Django-092E20?style=for-the-badge&logo=django&labelColor=222222&color=092E20)
&nbsp;
![Nextdotjs Badge](https://img.shields.io/badge/nextdotjs-000000?style=for-the-badge&logo=nextdotjs&labelColor=222222)
&nbsp;
![TailwindCSS Badge](https://img.shields.io/badge/tailwindcss-06B6D4?style=for-the-badge&logo=tailwindcss&labelColor=222222)
&nbsp;
![PostgreSQL Badge](https://img.shields.io/badge/postgresql-4169E1?style=for-the-badge&logo=postgresql&labelColor=222222)
&nbsp;
![Docker Badge](https://img.shields.io/badge/docker-2496ED?style=for-the-badge&logo=docker&labelColor=222222)


## Getting Started

### Pre-requisites

- Git - a tool for version control and collaboration
- [Docker Desktop](https://docs.docker.com/get-started/get-docker/) - a tool to containerise apps to ensure running consistency across various environments
- (Optional) [pgAdmin](https://www.pgadmin.org/download/) - a tool used for managing databases through a user-friendly graphical interface

### 1. Clone the Repository

Clone this repository and navigate into the project folder:

```shell
git clone git@github.com:softwarelab3/2006-SCSA-100.git
cd 2006-SCSA-100
```

### 2. Build and Run the Application

Build the container images and start them:

```shell
docker-compose up --build
```

Note: You can hit the `CTRL + C` keys simultaneously in the terminal to stop the application.

### 3. Run Database Migrations & Create Superuser

```shell
# Run migrations
docker-compose exec backend python manage.py migrate

# Create superuser
docker-compose exec backend python manage.py createsuperuser
```

### 4. Access the Applications
- Frontend (*Next.js*): http://localhost:3000/
- Backend (*Django REST API*): http://localhost:8000/
- Database (*PostgreSQL*) for pgAdmin: `localhost:5432`

##

### Useful Commands

#### Makemigrations

To generate new migration files when you edit Django models (*e.g. creating a new model, changing a field*).

```shell
docker-compose exec backend python manage.py makemigrations
```

Note: This command does not actually apply any changes to the actual database, for that, you will have to run the `migrate` command as detailed below.

#### Migrate

To apply changes defined in the migration files to the database.

```shell
docker-compose exec backend python manage.py migrate
```

Note: Run this command after pulling code that contains new migration files, or after running the above command, `makemigrations`, yourself.

## License

This project is for educational purposes only.