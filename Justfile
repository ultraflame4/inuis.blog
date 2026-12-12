set dotenv-load := true

export DATA_DIR := "./temp/data"

_:
    just --list

[parallel]
dev: _dev-server-proxied (client "dev")

[env("PUBLIC_ADDR", "http://localhost:5173")]
_dev-server-proxied:
    go run .

server:
    go run .

[working-directory("./web")]
client *args:
    npm run {{ args }}

configure: _configure_client

[working-directory("./web")]
_configure_client:
    npm install

# Build the client, and go server into a single binary
build:
    just client build
    rm -rf ./embed/dist
    mv ./web/build ./embed/dist
    mkdir -p ./bin
    go build -o ./bin/app .

# Builds and run the binary
build-x: build
    ./bin/app

# Builds and runs the docker image
image-run:
    docker build -t inuis:dev . --progress=plain
    echo http://localhost:5173
    _run_docker_ctn

[env("PUBLIC_ADDR", "http://localhost:5173")]
_run_docker_ctn:
    env | grep -i OIDC_ > .env.docker
    docker run  \
        --env-file .env.docker  \
        -e HOST \
        -e PORT \
        -e PUBLIC_ADDR \
        -e DATA_DIR \
        -e COPYRIGHT_NAME \
        -e DATABASE_DRIVER \
        -e DATABASE_URL \
        -e MAX_SESSION_AGE \
        -e BRAND_NAME \
        -e REQUIRE_INVITE_CODE \
        -e ALLOW_SIGNUP \
        -e AUTO_INIT \
        -p 5173:8080 --rm -e HOST=0.0.0.0  --name inuis-test inuis:dev 
