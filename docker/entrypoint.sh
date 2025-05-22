#!/bin/sh

echo "Generating runtime environment file..."

cat <<EOF > /usr/share/nginx/html/assets/env.json
{
  "devMode": ${APP_DEV_MODE:-false},
  "environmentName": "${APP_ENV_NAME:-docker runtime}",
  "environmentCode": "${APP_ENV_CODE:-docker}",
  
  "anakonApiServiceBaseUrl": "${APP_ANAKON_API_SERVICE_URL}",
  
  "elasticBaseUrl": "${APP_ELASTIC_URL}",
  "elasticLogin": "${APP_ELASTIC_LOGIN}",
  "elasticPassword": "${APP_ELASTIC_PASSWORD}"
}
EOF

echo "✔️  env.json generated."

exec nginx -g "daemon off;"
