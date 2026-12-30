# Не пестрее ли фон, чем вещи, на которые жмут: средний разброс яркости в окошках
# 9×9 точек. Фон должен быть заметно тише (отзыв игрока на первую казарму: «утягивает
# внимание с важных вещей на задний план»; там было 12 у фона против 9 у вещей).
#   bl/bin/python tools/room-bake/busy.py <папка со слоями> <картинка.webp> [ещё …]
import sys, bpy, numpy as np
from PIL import Image
im = bpy.data.images.load(sys.argv[1] + '/ids.exr'); W, H = im.size; a = np.empty(W * H * 4, np.float32); im.pixels.foreach_get(a); ids = np.nan_to_num(a.reshape(H, W, 4)[::-1, :, 0].copy())
K = 9; cut = lambda q: q[:H // K * K, :W // K * K].reshape(H // K, K, W // K, K)
for p in sys.argv[2:]:
    q = np.array(Image.open(p).convert('RGBA').resize((W, H)), np.float32); sd = cut(q[..., :3] @ np.array((.3, .59, .11), np.float32)).std((1, 3)); I = cut(ids).mean((1, 3)); solid = cut(q[..., 3] > 250).all((1, 3))
    print(p.split('/')[-1], '— фон %.1f, вещи %.1f' % (sd[solid & (I < .02)].mean(), sd[solid & (I > .98)].mean()))
