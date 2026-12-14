using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using Microsoft.Xna.Framework;
using Hackathon.Utility;
using Hackathon.Screens;
using Microsoft.Xna.Framework.Input;
using Microsoft.Xna.Framework.Graphics;

namespace Hackathon.GameObjects
{
    class Shop
    {
        Texture2D texture;
        public List<Item> items;
        public bool Active = false;
        KeyboardControl KeyboardControl;

        public Shop(Texture2D texture)
        {
            this.texture = texture;
            items = new List<Item>();
            Active = false;
            InitializeItems();
            KeyboardControl = InGameScreen.KeyboardControl;
        }

        private void InitializeItems()
        {
            items.Add(new Item(InGameScreen.PotionTexture, "Health Potion", 70, 10, 0, 0, 0, 0.0f, 0.0f));
            items.Add(new Item(InGameScreen.BlasterTexture, "Blaster", 1300, 0, 11, 0, 0, 0.0f, 0.0f));
            items.Add(new Item(InGameScreen.BootsTexture, "Boots", 1800, 0, 0, 2, 0, 0.0f, 0.0f));
            items.Add(new Item(InGameScreen.NecklaceTexture, "Necklace of Wisdom", 3000, 0, 0, 0, 0, 0.0f, 0.2f));
            items.Add(new Item(InGameScreen.GogglesTexture, "Goggles", 1500, 0, 0, 0, 200, 0.0f, 0.0f));
            items.Add(new Item(InGameScreen.BoosterTexture, "Booster", 2200, 0, 0, 0, 0, 2.0f, 0.0f));
        }

        public void Update(GameTime gameTime)
        {
            if (KeyboardControl.KeyPressed(Keys.B))
            {
                Active = !Active;
            }

            if (Active)
            {
                if (KeyboardControl.KeyPressed(Keys.D1))
                {
                    InGameScreen.player.BuyItem(items[0]);
                    Active = false;
                }
                else if (KeyboardControl.KeyPressed(Keys.D2))
                {
                    InGameScreen.player.BuyItem(items[1]);
                    Active = false;
                }
                else if (KeyboardControl.KeyPressed(Keys.D3))
                {
                    InGameScreen.player.BuyItem(items[2]);
                    Active = false;
                }
                else if (KeyboardControl.KeyPressed(Keys.D4))
                {
                    InGameScreen.player.BuyItem(items[3]);
                    Active = false;
                }
                else if (KeyboardControl.KeyPressed(Keys.D5))
                {
                    InGameScreen.player.BuyItem(items[4]);
                    Active = false;
                }
                else if (KeyboardControl.KeyPressed(Keys.D6))
                {
                    InGameScreen.player.BuyItem(items[5]);
                    Active = false;
                }
            }
        }

        public void Draw(SpriteBatch spriteBatch)
        {
            float d = MathHelper.Min(Game1.ViewportY, Game1.ViewportX);
            float dist = MathHelper.Max(Game1.ViewportY, Game1.ViewportX);
            d /= 1500;
            d = MathHelper.Clamp(d, 0, 1);

            Rectangle destinationRectangle = new Rectangle(Game1.ViewportX - (int)(texture.Width * d), 0, (int)(texture.Width * d), (int)(texture.Height * d));
            spriteBatch.Draw(InGameScreen.healthBlack, destinationRectangle, Color.White * 0.5f);
            spriteBatch.Draw(texture, destinationRectangle, Color.White);
        }
    }
}
