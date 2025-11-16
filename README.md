<h1 align="center">
<b>Eventure</b><br/>
<p style="font-size:16px;font-weight:normal;">✨The Easiest Way to Discover Events!✨</p>
</h1>

<div align="center">
<p>NTU AY2025/26 Semester 1 | 2006-SCSA-100 Group Project</p>

[![Use Case Diagram Badge](https://img.shields.io/badge/Use%20Case%20Diagram-D5E8D4?style=for-the-badge&logo=opsgenie&logoColor=FFFFFF&logoSize=auto&labelColor=222222)](https://github.com/softwarelab3/2006-SCSA-100/blob/main/lab3/Use_Case_Diagram.jpg "Use Case Diagram")
&nbsp;
[![Class Diagram Badge](https://img.shields.io/badge/Class%20Diagram-F8CECC?style=for-the-badge&logo=diagramsdotnet&logoColor=FFFFFF&logoSize=auto&labelColor=222222)](https://github.com/softwarelab3/2006-SCSA-100/blob/main/lab5/Class_Diagram.png "Class Diagram")
&nbsp;
[![Sequence Diagrams Badge](https://img.shields.io/badge/Sequence%20Diagrams-FFF6B6?style=for-the-badge&logo=miro&logoSize=auto&labelColor=222222)](https://github.com/softwarelab3/2006-SCSA-100/blob/main/lab3/sequence_diagrams/Sequence_Diagram-AuthFlow.jpg "Sequence Diagrams")

👆 Quick links above! 👆


<p align="center">
<a href="#introduction">Introduction</a> &nbsp;&bull;&nbsp;
<a href="#project-structure">Project Structure</a> &nbsp;&bull;&nbsp;
<a href="#system-overview">System Overview</a> &nbsp;&bull;&nbsp;
<a href="#team-members">Team Members</a> &nbsp;&bull;&nbsp;
<a href="#getting-started">Getting Started</a>
</p>
</div>

## Introduction
This project is developed as part of the SC2006, Software Engineering, module assignment at Nanyang Technological University, Singapore. 

***Eventure*** is a web application, built for both desktop and mobile, that **simplifies event discovery in Singapore** through an **interactive, swipe-based interface**. 

The platform aggregates event listings from sources like *Ticketmaster* while **empowering small local organisers to create and promote their own events**. Built with software engineering best practices in mind, ***Eventure*** supports Singapore's Smart Nation initiative by enhancing community engagement and enabling digital transformation for local SMEs.

![App Showcase 01](lab5/Showcase01.png)
![App Showcase 02](lab5/Showcase02.png)
![App Showcase 03](lab5/Showcase03.png)

### [🔗 Watch our App Demo here!](https://youtu.be/Yu_0OTZsZuc)

[![Watch the video](https://img.youtube.com/vi/Yu_0OTZsZuc/maxresdefault.jpg)](https://youtu.be/Yu_0OTZsZuc)


## Project Structure
- `lab1/`  
  Stores the deliverables for Lab#1 (*Functional & Non-functional Requirements, Data Dictionary, Use Case Model, and UI mockup*).
- `lab2/`  
  Stores the deliverables for Lab#2 (*Use Case Model, Class Diagram, Sequence Diagrams, Initial Dialog Map*).
- `lab3/`  
  Stores the deliverables for Lab#3 (*System Architecture Diagram, and all previous deliverables*).
- `lab4/`  
  Stores the deliverables for Lab#4 (*Test Case and Testing Results, and Demo Script*).
- `lab5/`  
  Stores the deliverables for Lab#5 (*Software Requirements Specifications (SRS), Meeting Minutes, Demo Video, Index File, etc*).
- `backend/`  
  **Django REST API backend files.** Handles server-side logic and database management.
  - `accounts/` Handles account management, authentication APIs, and email service.
  - `api/` Handles generic application logic and APIs (*e.g. endpoint to trigger fetching of data from TicketMaster API*), and contains dummy data for testing.
  - `config/` Main Django project configuration and URL routing.
  - `event/` Handles event management and user-event interaction (*e.g. save/dismiss event*) APIs.
  - `notifications/` Handles notification management APIs.
- `frontend/`  
  **Next.js web application frontend files.** Handles client-side UI and user interaction.
  - `src/`
    - `app/` App router.
    - `components/` Reusable UI components (*e.g. header, footer, search input, etc*).
    - `lib/` Utility functions.
    - `styles/` Global and component-specific styling.
    - `types/` TypeScript type definitions used across components.
  - `public/` Static assets (*e.g. images, icons, fonts, etc*).


## Team Members

SCSA Group 5 Members:

| **Name**                 | **GitHub Profile**                                  | **Student Email Address** |
|--------------------------|-----------------------------------------------------|--------------------------|
| Suresh Visrut            | [![GitHub Badge](https://img.shields.io/badge/visrutsuresh-%23181717?logo=github)](https://github.com/visrutsuresh) | VISRUT001@e.ntu.edu.sg   |
| Gerald Koh               | [![GitHub Badge](https://img.shields.io/badge/callmegerlad-%23181717?logo=github)](https://github.com/callmegerlad) | GKOH015@e.ntu.edu.sg |
| Koh Wei Zhe              | [![GitHub Badge](https://img.shields.io/badge/kwz5-%23181717?logo=github)](https://github.com/kwz5) | KOHW0098@e.ntu.edu.sg    |
| Sherry Oh                | [![GitHub Badge](https://img.shields.io/badge/caffeinatedberry-%23181717?logo=github)](https://github.com/caffeinatedberry) | OH0001RY@e.ntu.edu.sg    |
| Saffanah D/O Mubarak Ali | [![GitHub Badge](https://img.shields.io/badge/saff1511-%23181717?logo=github)](https://github.com/saff1511) | SAFFANAH001@e.ntu.edu.sg |
| Zou Ning                 | [![GitHub Badge](https://img.shields.io/badge/znzy0414-%23181717?logo=github)](https://github.com/znzy0414) | ZOUN0002@e.ntu.edu.sg    |


## System Overview

### System Architecture
![System Architecture Diagram for Eventure](lab4/System_Architecture_Diagram.png "System Architecture Diagram")

### Tech Stack

![Tech Stack (Containerisation)](https://img.shields.io/badge/containerisation%3A-222222?style=for-the-badge) &nbsp; ![Docker Badge](https://img.shields.io/badge/docker-2496ED?style=for-the-badge&logo=docker&labelColor=222222)

![Tech Stack (Frontend)](https://img.shields.io/badge/frontend%3A-222222?style=for-the-badge) &nbsp; ![Next.js Badge](https://img.shields.io/badge/next.js-000000?style=for-the-badge&logo=nextdotjs&labelColor=222222) ![TailwindCSS Badge](https://img.shields.io/badge/tailwindcss-06B6D4?style=for-the-badge&logo=tailwindcss&labelColor=222222) ![TypeScript Badge](https://img.shields.io/badge/typescript-3178C6?style=for-the-badge&logo=typescript&labelColor=222222)

![Tech Stack (Backend)](https://img.shields.io/badge/backend%3A-222222?style=for-the-badge) &nbsp; ![Django Badge](https://img.shields.io/badge/Django-092E20?style=for-the-badge&logo=django&labelColor=222222&color=092E20) ![PostgreSQL Badge](https://img.shields.io/badge/postgresql-4169E1?style=for-the-badge&logo=postgresql&labelColor=222222) ![Python Badge](https://img.shields.io/badge/python-3776AB?style=for-the-badge&logo=python&labelColor=222222)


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

### 2. Load Environment Variables

Load the required environment variables from the frontend and backend `.env` files by copying from their respective example files below:

```shell
cp ./frontend/.env.example ./frontend/.env
cp ./backend/.env.example ./backend/.env
```

Then, replace the placeholders in `./frontend/.env` and `./backend/.env`, such as API keys and secrets, with its actual values.

### 3. Build and Run the Application

Build the container images and start them:

```shell
docker-compose up --build
```

> 📝 Note: You can hit the `CTRL` + `C` keys simultaneously in the terminal to stop the application.

### 4. Run Database Migrations

Apply migrations to set up the database for the first time:

```shell
# Run migrations
docker-compose exec backend python manage.py migrate
```

### 5. (Optional) Run Unit Tests

We can then, optionally, verify that all individual functions of the backend are working correctly by running the automated test suite:

```shell
# Run the backend unit test suite
docker-compose exec backend python manage.py test
```

If all tests pass, you should see something like this:

```shell
Found 18 test(s).
Creating test database for alias 'default'...
System check identified no issues (0 silenced).
..................
----------------------------------------------------------------------
Ran 18 tests in 3.985s

OK
Destroying test database for alias 'default'...
```

And this tells us that our environment is set up correctly up to this point.

### 6. Load Initial Data

Populate the database with initial sample data:

```shell
# Load initial sample data
docker-compose exec backend python manage.py loaddata sample_data
```

Upon loading initial data, representative accounts will be created with the following credentials:

| **Testing Accounts** | **Role**  | **Email Address** | **Password** | **Is Staff** |
|----------------------|-----------|-------------------|--------------|--------------|
| admin (`superuser`)  | ADMIN     | admin@example.com | password     | ✓            |
| user1                | USER      | user1@example.com | password     | ✗            |
| org1                 | ORGANISER | org1@example.com  | password     | ✗            |

> 📝 Note: These credentials are for local development and testing only!

### 7. Accessing the Applications

Once all the containers are up and running, you will be able to access the various parts of the application:

- **Frontend (*Next.js*)**: http://localhost:3000/  
    Runs the client-side application with hot reload enabled for development environment.

- **Backend (*Django REST API*)**: http://localhost:8000/api/  
    The root API endpoint of the application.

  - **Obtain Access Token**: http://localhost:8000/api/token/  
        Obtain the JWT access and refresh tokens for API authentication. To log in, use the superuser credentials as detailed above, [here](#4-load-initial-data).

  - **Django Admin Site**: http://localhost:8000/admin/  
        Admin interface for us to quickly and easily manage model data (*e.g. add new user, change user's email address*). To log in, use the superuser credentials as detailed above, [here](#4-load-initial-data).

  - **API Documentation**: http://localhost:8000/api/docs/  
        Auto-generated interactive OpenAPI 3.0 documentation using Swagger UI for exploring and testing all available API endpoints.

- **Database (*PostgreSQL*) for pgAdmin**: `localhost:5432`  
    Credentials for establishing a connection are defined in the `docker-compose.yml` file under the `db` service.

### 8. Set up development environment

To start development, we will create a dedicated virtual environment on our local machines for this project.

```shell
cd backend
python3 -m venv venv
```

To activate the virtual environment we just created, follow the instructions for your respective operating system.

#### Unix-based Systems (e.g. Linux, macOS)

Use the `source` command:

```shell
source venv/bin/activate
```

#### Windows

In Command Prompt (cmd.exe):

```cmd
venv\Scripts\activate.bat
```

In PowerShell:

```ps
venv\Scripts\Activate.ps1
```

#### (DONT DO THIS YET) Deactivate the Virtual Environment

```shell
deactivate
```

### 9. Install Packages in New Virtual Environment

Finally, ensure that you are still in the `backend/` directory, install all required dependencies to finish setting up our virtual environment.

```shell
pip install -r requirements.txt
```

And likewise, we install all the required packages for the frontend.

```shell
cd ../frontend
npm i
```

> 📝 Note: Run the above commands everytime a new package is installed, or dependencies have been updated in a new commit.

### (Optional) 10. Populate the database with external API data

You can optionally populate the database with real **Event** data fetched from the **Ticketmaster API**.

> ⚠️ **Pre-requisite!**  
> Ensure you’ve added a valid **Ticketmaster API key** in your `.env` file before running this command.  
> Otherwise, the command will fail to fetch data.

Go to the backend API website and send a POST request to trigger the `fetch_tm` Django management command: http://localhost:8000/api/fetch_events/

**OR** 

Run the following command from the project root:
```shell
docker-compose exec backend python manage.py fetch_tm
```

| **Flag**           | **Description**                                                                                               | **Default** |
|--------------------|---------------------------------------------------------------------------------------------------------------|-------------|
| `--keyword`        | Keyword to search and retrieve events on. Use `_` for spacing.                                                | *None*      |
| `--tags`           | Fetch events matching the given tag(s). Common examples include `music`, `pop`, `food\-\&\-drink`, `concert`. | *None*      |
| `--restrict-venue` | Restrict events to Singapore venues. Set to `False` to fetch events globally.                                 | `True`      |
| `--page`           | Retrieve events from a specific page of results.                                                              | `0`         |
| `--max-pages`      | Maximum number of pages to fetch from the API.                                                                | `1`         |

#### Example Usage
The following command fetches concert events from 3 pages of results, without restricting to Singapore-only venues:
```shell
docker-compose exec backend python manage.py fetch_tm --restrict-venue=False --max-pages=3 --tags=concert
```

Use the following command to fetch more Singapore-related events (*due to TicketMaster's API being incomplete at the moment*):
```shell
docker-compose exec backend python manage.py fetch_tm --keyword=singapore --max-pages=3
```

##

### Useful Commands

#### Makemigrations (Backend)

To generate new migration files when you edit Django models (*e.g. creating a new model, changing a field*).

```shell
# Make migrations
docker-compose exec backend python manage.py makemigrations
```

> 📝 Note: This command does not actually apply any changes to the actual database, for that, you will have to run the `migrate` command as detailed below.

#### Migrate (Backend)

To apply changes defined in the migration files to the database.

```shell
# Run migrations
docker-compose exec backend python manage.py migrate
```

When to use:
- after you have pulled code that contains new or update migration files, or 
- after running the above command, `makemigrations`, yourself to apply your own model changes.

#### Remove All Existing Data (Backend)

Deletes all existing data from the database.

```shell
# Run migrations
docker-compose exec backend python manage.py flush
# (Optional) Load initial sample data again
docker-compose exec backend python manage.py loaddata sample_data
```

When to use:
- to return the database to a clean state for testing or development, or
- to repopulate database with updated sample data file, or
- facing issues with data being inconsistent with database migrations (*errors when running `migrate` or `makemigrations`*).

#### Installing New Dependencies (Backend)

1. To install new Python packages inside the Docker container. You would use this instead of `pip install <package-name>`:
    ```shell
    docker-compose exec backend pip install <package-name>
    ```

2. Freeze all currently installed Python packages (*with their exact versions*) in the virtual environment and write them to `requirements.txt`, to ensure that the environment is consistent across everyone's devices:
    ```shell
    docker-compose exec backend pip freeze > backend/requirements.txt
    ```

#### Installing New Dependencies (Frontend)

1. To install new npm packages inside the Docker container. You would use this instead of `npm install <package-name>`:
    ```shell
    docker-compose exec frontend npm install <package-name>
    ```

2. The above command automatically updates the `package.json` and `package-lock.json`. No action required here.


## License

This project is for educational purposes only.
