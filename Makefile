SERVER_PORT=8080

all: run

run:
	python3 -m http.server $(SERVER_PORT)
