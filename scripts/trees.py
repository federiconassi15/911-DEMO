# Convert the native canopy renderer's material channels for the 2D track pass.
from PIL import Image
import numpy as np
x=np.fromfile('work/race/oak',np.uint8).reshape((768,3072,4)).astype(np.float32)/255
d,leaves,z,a=x.transpose(2,0,1)
lum=(.28+1.05*d)*(.36+.51*d+.21*z)
tex=np.stack([(62+47*leaves)*lum,(44+96*leaves)*lum,(28+39*leaves)*lum,a*255],axis=2)
Image.fromarray(np.uint8(np.clip(tex,0,255))).resize((1536,384),Image.Resampling.LANCZOS).save('site/canopy.webp',quality=84)
