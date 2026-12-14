using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using Hackathon.Screens;
using Microsoft.Xna.Framework;
using Microsoft.Xna.Framework.Graphics;

namespace Hackathon.GameObjects
{
    class StatsBar
    {
        Player player;
        SpriteFont spriteFont;

        string level, exp, dmg, hp, speed, money;
        Vector2 levelPos, expPos, dmgPos, hpPos, speedPos, moneyPos;

        public StatsBar()
        {
            player = InGameScreen.player;
            spriteFont = Game1.spriteFont;

            level = exp = dmg = hp = speed = money = "";

            levelPos = new Vector2(230, Game1.ViewportY - 40);
            expPos = new Vector2(360, Game1.ViewportY - 40);
            dmgPos = new Vector2(550, Game1.ViewportY - 40);
            hpPos = new Vector2(680, Game1.ViewportY - 40);
            speedPos = new Vector2(1000, Game1.ViewportY - 40);
        }

        public void Update(GameTime gameTime)
        {
            levelPos = new Vector2(230, Game1.ViewportY - 40);
            expPos = new Vector2(360, Game1.ViewportY - 40);
            dmgPos = new Vector2(620, Game1.ViewportY - 40);
            hpPos = new Vector2(730, Game1.ViewportY - 40);
            speedPos = new Vector2(900, Game1.ViewportY - 40);

            level = player.level.ToString();
            exp = player.experience + " / " + player.nextLevel;
            dmg = player.baseDamage.ToString() + "+" + player.GetBonusDmg();
            hp = player.health.ToString();
            money = player.money.ToString();
        }

        public void Draw(SpriteBatch spriteBatch)
        {
            float d = MathHelper.Min(Game1.ViewportY, Game1.ViewportX);
            float dist = MathHelper.Max(Game1.ViewportY, Game1.ViewportX);
            d /= 1000;
            d = MathHelper.Clamp(d, 0, 1);

            float mmap = InGameScreen.miniMap.Width * d;

            d = MathHelper.Clamp(d, 0.5f, 1);

            float height = 40 * d;
            float width = 601 * d;

            spriteBatch.Draw(InGameScreen.healthBlack, new Rectangle((int)mmap, Game1.ViewportY-(int)height, Game1.ViewportX, (int)height), Color.White*0.5f);
            spriteBatch.Draw(InGameScreen.infoTexture, new Rectangle((int)mmap+20, Game1.ViewportY - (int)height, (int)width, (int)height), Color.White);

            Color textColor = Color.White;

            spriteFont.Spacing = 0;

            Vector2 hpPos = new Vector2(mmap + d * 95, Game1.ViewportY - 36 * d);
            Vector2 expPos = new Vector2(mmap + d * 230, Game1.ViewportY - 36 * d);
            Vector2 levelPos = new Vector2(mmap + d * 405, Game1.ViewportY - 36 *d);
            Vector2 dmgPos = new Vector2(mmap + d * 525, Game1.ViewportY - 36 * d);
            Vector2 moneyPos = new Vector2(mmap + d * 640, Game1.ViewportY - 36 * d);

            spriteBatch.DrawString(spriteFont, exp, expPos, textColor, 0, Vector2.Zero, d, SpriteEffects.None, 1f);
            spriteBatch.DrawString(spriteFont, level, levelPos, textColor, 0, Vector2.Zero, d, SpriteEffects.None, 1f);
            spriteBatch.DrawString(spriteFont, dmg, dmgPos, textColor, 0, Vector2.Zero, d, SpriteEffects.None, 1f);
            spriteBatch.DrawString(spriteFont, hp, hpPos, textColor, 0, Vector2.Zero, d, SpriteEffects.None, 1f);
            spriteBatch.DrawString(spriteFont, money, moneyPos, textColor, 0, Vector2.Zero, d, SpriteEffects.None, 1f);

            for (int i = 0; i < player.items.Count; i++)
            {
                player.items[i].Draw(spriteBatch, (int)(1000 * d) + i * ((int)(player.items[i].Width * d) + 3), Game1.ViewportY - (int)(39 * d), d);
            }
        }
    }
}
