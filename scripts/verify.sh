B=http://localhost:8001/api
P() { python3 -c "import sys,json;d=json.load(sys.stdin);print($1)" 2>/dev/null; }
echo "=== 1. Admin login (promoted account) ==="
ADMIN=$(curl -s -X POST $B/auth/login -H "Content-Type: application/json" -d '{"email":"goutaminageshgunaga@gmail.com","password":"Admin@123","role":"admin"}' | P "d['access_token']")
echo "token len: ${#ADMIN}"
echo "=== 2. Unauthorized email -> reject ==="
curl -s -X POST $B/auth/register/student -H "Content-Type: application/json" -d '{"email":"hacker@evil.com","password":"Xyz@1234"}'; echo
echo "=== 3. Authorized dataset email -> success ==="
REG=$(curl -s -X POST $B/auth/register/student -H "Content-Type: application/json" -d '{"email":"deekshithakumari28@gmail.com","password":"Pass@1234"}')
STU=$(echo "$REG" | P "d['access_token']")
echo "$REG" | P "(d['user']['name'], d['user']['usn'], d['user']['branch'], d['user']['registration_status'])"
echo "=== 4. Duplicate registration -> 400 ==="
curl -s -X POST $B/auth/register/student -H "Content-Type: application/json" -d '{"email":"deekshithakumari28@gmail.com","password":"Pass@1234"}'; echo
echo "=== 5. Invalid time range -> 400 ==="
curl -s -X POST $B/drives -H "Authorization: Bearer $ADMIN" -H "Content-Type: application/json" -d '{"company":"TCS","role":"SDE","date":"2026-09-20","start_time":"13:00","end_time":"10:00","venue":"Auditorium","latitude":12.87,"longitude":74.84}'; echo
echo "=== 6. Valid drive today 00:00-23:59 ==="
TODAY=$(TZ=Asia/Kolkata date +%F)
DR1=$(curl -s -X POST $B/drives -H "Authorization: Bearer $ADMIN" -H "Content-Type: application/json" -d "{\"company\":\"Infomatics Corp\",\"role\":\"Trainee\",\"date\":\"$TODAY\",\"start_time\":\"00:00\",\"end_time\":\"23:59\",\"venue\":\"Main Auditorium\",\"latitude\":12.8746,\"longitude\":74.8437,\"allowed_radius_m\":150}")
D1=$(echo "$DR1" | P "d['id']"); echo "drive1=$D1"
echo "=== 7. Drive tomorrow -> attendance rejected (not started) ==="
TMR=$(TZ=Asia/Kolkata date -d tomorrow +%F)
DR2=$(curl -s -X POST $B/drives -H "Authorization: Bearer $ADMIN" -H "Content-Type: application/json" -d "{\"company\":\"Wipro\",\"role\":\"ASE\",\"date\":\"$TMR\",\"start_time\":\"10:00\",\"end_time\":\"13:00\",\"venue\":\"Seminar Hall\",\"latitude\":12.8746,\"longitude\":74.8437}")
D2=$(echo "$DR2" | P "d['id']")
curl -s -X POST $B/attendance/mark -H "Authorization: Bearer $STU" -H "Content-Type: application/json" -d "{\"drive_id\":\"$D2\",\"latitude\":12.8746,\"longitude\":74.8437}"; echo
echo "=== 8. In-window + inside geofence -> Present ==="
curl -s -X POST $B/attendance/mark -H "Authorization: Bearer $STU" -H "Content-Type: application/json" -d "{\"drive_id\":\"$D1\",\"latitude\":12.8746,\"longitude\":74.8437}" | P "(d['status'], d['distance_m'])"
echo "=== 8b. Duplicate attendance -> 400 ==="
curl -s -X POST $B/attendance/mark -H "Authorization: Bearer $STU" -H "Content-Type: application/json" -d "{\"drive_id\":\"$D1\",\"latitude\":12.8746,\"longitude\":74.8437}"; echo
echo "=== 9. Referral flow + chat (text/link/file) ==="
ALU=$(curl -s -X POST $B/auth/login -H "Content-Type: application/json" -d '{"email":"alumni1@canara.edu","password":"Password@123","role":"alumni"}' | P "d['access_token']")
ALU_ID=$(curl -s $B/auth/me -H "Authorization: Bearer $ALU" | P "d['id']")
REF=$(curl -s -X POST $B/referrals -H "Authorization: Bearer $STU" -H "Content-Type: application/json" -d "{\"alumni_id\":\"$ALU_ID\",\"message\":\"Please refer me for SDE role\"}")
RID=$(echo "$REF" | P "d['id']"); echo "referral=$RID"
curl -s -X POST $B/referrals/$RID/messages -H "Authorization: Bearer $STU" -H "Content-Type: application/json" -d '{"text":"Hello sir, sharing my details"}' | P "d['message_type']"
curl -s -X POST $B/referrals/$RID/messages -H "Authorization: Bearer $STU" -H "Content-Type: application/json" -d '{"text":"My portfolio","link":"https://github.com/example"}' | P "d['message_type']"
echo -n "bad link (javascript:) -> "; curl -s -X POST $B/referrals/$RID/messages -H "Authorization: Bearer $STU" -H "Content-Type: application/json" -d '{"link":"javascript:alert(1)"}'; echo
echo "hello resume" > /tmp/resume_test.txt
FMSG=$(curl -s -X POST $B/referrals/$RID/files -H "Authorization: Bearer $STU" -F "file=@/tmp/resume_test.txt")
echo "$FMSG" | P "(d['message_type'], d['file']['filename'], d['file']['size'])"
FID=$(echo "$FMSG" | P "d['id']")
echo -n "bad ext (.exe) -> "; echo x > /tmp/evil.exe; curl -s -X POST $B/referrals/$RID/files -H "Authorization: Bearer $STU" -F "file=@/tmp/evil.exe"; echo
echo "=== 10. Alumni reads chat + downloads file ==="
curl -s $B/referrals/$RID/messages -H "Authorization: Bearer $ALU" | P "[(m['message_type']) for m in d]"
echo -n "alumni download content: "; curl -s $B/referrals/files/$FID -H "Authorization: Bearer $ALU"
echo "=== 11. Admin blocked from referral APIs ==="
for u in "GET /referrals/mine" "GET /referrals/$RID/messages" "GET /referrals/files/$FID" "GET /reports/referrals"; do
  M=${u%% *}; U=${u#* }
  echo -n "$U -> "; curl -s -o /dev/null -w "%{http_code}\n" -X $M "$B$U" -H "Authorization: Bearer $ADMIN"
done
echo "=== 12. Unrelated student blocked ==="
REG2=$(curl -s -X POST $B/auth/register/student -H "Content-Type: application/json" -d '{"email":"aaraf.ak96@gmail.com","password":"Pass@1234"}')
STU2=$(echo "$REG2" | P "d['access_token']")
echo -n "student2 GET messages -> "; curl -s -o /dev/null -w "%{http_code}\n" $B/referrals/$RID/messages -H "Authorization: Bearer $STU2"
echo -n "student2 GET file -> "; curl -s -o /dev/null -w "%{http_code}\n" $B/referrals/files/$FID -H "Authorization: Bearer $STU2"
echo "=== 13. Admin analytics keys (no referrals) ==="
curl -s $B/analytics/admin -H "Authorization: Bearer $ADMIN" | P "sorted(d.keys())"
echo "=== 14. Admin edits drive (PATCH) ==="
curl -s -X PATCH $B/drives/$D1 -H "Authorization: Bearer $ADMIN" -H "Content-Type: application/json" -d '{"venue":"Updated Auditorium"}' | P "(d['venue'], d['start_time'], d['end_time'])"
echo "=== 15. Dataset RBAC ==="
echo -n "student -> "; curl -s -o /dev/null -w "%{http_code}\n" "$B/users/dataset/students" -H "Authorization: Bearer $STU"
echo -n "alumni -> "; curl -s -o /dev/null -w "%{http_code}\n" "$B/users/dataset/students" -H "Authorization: Bearer $ALU"
echo -n "admin search -> "; curl -s "$B/users/dataset/students?search=deekshitha" -H "Authorization: Bearer $ADMIN" | P "[(x['name'],x['registration_status']) for x in d]"
echo "=== 16. Drive list for student hides coords ==="
curl -s $B/drives -H "Authorization: Bearer $STU" | P "[('latitude' in d, d.get('start_time'), d.get('end_time')) for d in d]"
