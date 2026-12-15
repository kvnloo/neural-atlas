import sys
from PIL import Image
for k in 'ABC':
    Image.open(f'{sys.argv[1]}/{k}_raw.png').convert('RGB').resize((1440, 900), Image.LANCZOS).save(f'{sys.argv[1]}/{k}.png')
