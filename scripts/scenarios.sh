#!/usr/bin/env bash
# Runs real end-to-end scenarios against a running server and saves the NDJSON streams.
# Usage: scripts/scenarios.sh [base_url]
BASE=${1:-http://localhost:3000}
OUT=docs/runs; mkdir -p $OUT
run() { curl -sN -X POST "$BASE/api/plan" -H 'content-type: application/json' -d "$2" > "$OUT/$1.ndjson"; }
run fest     '{"eventType":"College tech fest","eventDate":"2027-01-23","budget":150000,"guests":400,"currency":"INR","location":"Pune","startTime":"09:00","endTime":"18:00","preferences":"Hackathon, two workshops, keynote, prize ceremony. Veg food."}' &
run birthday '{"eventType":"Birthday party","eventDate":"2027-01-10","budget":20000,"guests":30,"currency":"INR","startTime":"16:00","endTime":"21:00","preferences":"Kid turning 8, superhero theme"}' &
run workshop '{"eventType":"Technical workshop on React","eventDate":"2027-02-05","budget":40000,"guests":60,"currency":"INR","location":"Bengaluru","startTime":"10:00","endTime":"17:00"}' &
run tight    '{"eventType":"College cultural fest","eventDate":"2027-01-30","budget":5000,"guests":200,"currency":"INR"}' &
wait
