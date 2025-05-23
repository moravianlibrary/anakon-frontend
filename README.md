# Anakon

This project was generated with [Angular CLI](https://github.com/angular/angular-cli) version 17.2.0.

## Development

### Run

`npm run start`

for a local dev server. Navigate to `http://localhost:4200/`.
The application will automatically reload if you change any of the source files.

## Build & Run

### Build

First define configuration in environment variables

```shell

export APP_DEV_MODE=false
export APP_ANAKON_API_SERVICE_URL="https://api.anakon.trinera.cloud/api/v3"

export APP_ELASTIC_URL="https://es8.trinera.cloud/anakon_test_5"
export APP_ELASTIC_LOGIN="elastic"
export APP_ELASTIC_PASSWORD="password"

```

Now run `npm run build` to build the project. 

The build artifacts will be stored in the `dist/` directory.

The environment configuration from `APP_*` variables will be stored into `dist/anakon-frontend/assets/env.json`

### Run

To test the the app you've just built 

`npx serve dist/anakon-frontend/browser -l 8181` 

And open in browser

`http://localhost:8181`

## Docker Build & Run

### Build
```
docker build -t anakon-frontend .
```

possibly including version tag  
```
docker build -t trinera/anakon-frontend:1.0.1 .
```

or including version tag and tag `latest`
```
docker build -t trinera/anakon-frontend:latest -t trinera/anakon-frontend:1.0.1 .
```

### Push to Dockerhub

Only if you have write access to Dockerhub repository trinera/anakon-frontend.
You don't need this to run localy built Docker image.

```
docker push trinera/anakon-frontend:1.0.1
docker push trinera/anakon:latest
```

### Run Docker image

#### Local image

Run locally built Docker image

##### Run
```
docker run -p 1234:80 \
  -e APP_DEV_MODE=false \
  -e APP_ANAKON_API_SERVICE_URL=https://api.anakon.trinera.cloud/api/v3 \
  -e APP_ELASTIC_URL=https://elastic.example.com \
  -e APP_ELASTIC_LOGIN=login \
  -e APP_ELASTIC_PASSWORD=password \
trinera/anakon-frontend
```

##### Run exact version:
```
docker run -p 1234:80 \
  -e APP_DEV_MODE=false \
  -e APP_ANAKON_API_SERVICE_URL=https://api.anakon.trinera.cloud/api/v3 \
  -e APP_ELASTIC_URL=https://elastic.example.com \
  -e APP_ELASTIC_LOGIN=login \
  -e APP_ELASTIC_PASSWORD=password \
trinera/anakon-frontend:latest
```
or

```
docker run -p 1234:80 \
  -e APP_DEV_MODE=false \
  -e APP_ANAKON_API_SERVICE_URL=https://api.anakon.trinera.cloud/api/v3 \
  -e APP_ELASTIC_URL=https://elastic.example.com \
  -e APP_ELASTIC_LOGIN=login \
  -e APP_ELASTIC_PASSWORD=password \
trinera/anakon-frontend:1.0.1
```

#### Image pulled from Docker Hub

Run image that someone built and pushed to Dockerhub.

##### Run

```
docker pull trinera/anakon-frontend:latest
docker run -p 1234:80 \
  -e APP_DEV_MODE=false \
  -e APP_ANAKON_API_SERVICE_URL=https://api.anakon.trinera.cloud/api/v3 \
  -e APP_ELASTIC_URL=https://elastic.example.com \
  -e APP_ELASTIC_LOGIN=login \
  -e APP_ELASTIC_PASSWORD=password \
trinera/anakon-frontend
```

And open in browser

`http://localhost:1234`

## Running unit tests

Run `ng test` to execute the unit tests via [Karma](https://karma-runner.github.io).

## Running end-to-end tests

Run `ng e2e` to execute the end-to-end tests via a platform of your choice. To use this command, you need to first add a package that implements end-to-end testing capabilities.

## Further help

To get more help on the Angular CLI use `ng help` or go check out the [Angular CLI Overview and Command Reference](https://angular.io/cli) page.
