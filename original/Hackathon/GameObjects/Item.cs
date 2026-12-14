using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using Microsoft.Xna.Framework.Graphics;
using Microsoft.Xna.Framework;

namespace Hackathon.GameObjects
{
    class Item
    {
        Texture2D texture;
        public string name;

        public int hpRegeneration;
        public int dmgIncrement;
        public int speedIncrement;
        public int range;
        public float fireSpeedAmplify;
        public float expAmplify;
        public int price;

        public Item(Texture2D texture, string name, int price, int hpRegeneration, int dmgIncrement, int speedIncrement, int range, float fireSpeedAmplify, float expAmplify)
        {
            this.texture = texture;
            this.name = name;
            this.price = price;
            this.hpRegeneration = hpRegeneration;
            this.dmgIncrement = dmgIncrement;
            this.speedIncrement = speedIncrement;
            this.range = range;
            this.fireSpeedAmplify = fireSpeedAmplify;
            this.expAmplify = expAmplify;
        }

        public void Draw(SpriteBatch spriteBatch, int x, int y, float scale)
        {
            scale = MathHelper.Clamp(scale - 0.2f, 0.1f, 1.0f);
            spriteBatch.Draw(texture, new Rectangle(x, y, (int)(texture.Width * scale), (int)(texture.Height * scale)), Color.White);
        }

        public int Width
        {
            get { return texture.Width; }
        }

        public int Height
        {
            get { return texture.Height; }
        }
    }
}
