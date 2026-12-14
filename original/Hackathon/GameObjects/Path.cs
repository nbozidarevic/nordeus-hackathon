using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;

namespace Hackathon.GameObjects
{
    class Path
    {
        public List<ControlPoint> list;
        
        public Path()
        {
            list = new List<ControlPoint>();
        }

        public void Add(ControlPoint ControlPoint)
        {
            list.Add(ControlPoint);
        }

        public ControlPoint Get(int index)
        {
            return list[index];
        }

        public int Count
        {
            get { return list.Count; }
        }
    }
}
