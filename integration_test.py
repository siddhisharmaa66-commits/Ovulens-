import json
import urllib.request
import urllib.error

BASE_URL = 'http://127.0.0.1:8000'


def post(path, payload):
    data = json.dumps(payload).encode('utf-8')
    req = urllib.request.Request(
        f'{BASE_URL}{path}', data=data, headers={'Content-Type': 'application/json'}, method='POST'
    )
    with urllib.request.urlopen(req) as response:
        return json.loads(response.read().decode())


def get(path):
    with urllib.request.urlopen(f'{BASE_URL}{path}') as response:
        return json.loads(response.read().decode())


if __name__ == '__main__':
    print('Creating a sample user...')
    user = post('/users', {'name': 'Test User'})
    user_id = user['id']
    print('User created:', user)

    cycles = [
        {'start_date': '2025-01-01', 'end_date': '2025-01-05', 'flow': 'medium'},
        {'start_date': '2025-02-02', 'end_date': '2025-02-06', 'flow': 'heavy'},
        {'start_date': '2025-03-05', 'end_date': '2025-03-08', 'flow': 'light'},
        {'start_date': '2025-04-09', 'end_date': '2025-04-12', 'flow': 'medium'},
        {'start_date': '2025-05-11', 'end_date': '2025-05-15', 'flow': 'medium'},
        {'start_date': '2025-06-13', 'end_date': '2025-06-17', 'flow': 'heavy'},
        {'start_date': '2025-07-15', 'end_date': '2025-07-19', 'flow': 'light'},
        {'start_date': '2025-08-18', 'end_date': '2025-08-22', 'flow': 'medium'},
        {'start_date': '2025-09-20', 'end_date': '2025-09-24', 'flow': 'medium'},
        {'start_date': '2025-10-23', 'end_date': '2025-10-27', 'flow': 'heavy'},
        {'start_date': '2025-11-26', 'end_date': '2025-11-30', 'flow': 'medium'},
        {'start_date': '2025-12-30', 'end_date': '2026-01-03', 'flow': 'light'},
    ]

    print('Adding cycle records...')
    for cycle in cycles:
        record = {**cycle, 'user_id': user_id}
        result = post('/add-cycle', record)
        print('Added cycle:', result['start_date'], result['flow'])

    symptoms = [
        {'date': '2025-02-02', 'type': 'acne', 'severity': 2},
        {'date': '2025-04-09', 'type': 'fatigue', 'severity': 3},
        {'date': '2025-06-13', 'type': 'mood_swings', 'severity': 2},
        {'date': '2025-09-20', 'type': 'bloating', 'severity': 2},
        {'date': '2025-12-30', 'type': 'hair_fall', 'severity': 1},
    ]

    print('Adding symptoms...')
    for symptom in symptoms:
        record = {**symptom, 'user_id': user_id}
        result = post('/add-symptom', record)
        print('Added symptom:', result['date'], result['type'])

    print('Fetching history...')
    history = get(f'/get-cycles?user_id={user_id}')
    print('Cycles loaded:', len(history['cycles']))
    print('Symptoms loaded:', len(history['symptoms']))

    print('Running analysis...')
    analysis = post('/analyze', {'user_id': user_id})
    print('Analysis result:')
    print(json.dumps(analysis, indent=2))
